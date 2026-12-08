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
import { patchState, showToast, state } from '../state.js';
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
        <span class="field-label">¿Cuántos bebés deseas registrar?</span>
        <div class="row" style="gap:8px;">
          <span class="pill pill-lavender">${babies.length} ${babies.length === 1 ? 'bebé' : 'bebés'}</span>
          ${
            canAdd
              ? `<button type="button" class="btn btn-soft btn-sm" id="add-baby-draft" title="Agregar otro bebé" style="min-width:36px;padding:6px 12px;font-size:1rem;font-weight:800;line-height:1;">+</button>`
              : ''
          }
        </div>
      </div>

      ${babies
        .map(
          (b, idx) => `
        <div class="card" style="background:var(--soft-lavender-elevated);padding:12px;">
          <div class="row-between" style="margin-bottom:8px;">
            <strong style="font-size:0.84rem;color:var(--lavender-dark);">Bebé ${idx + 1}</strong>
            ${
              babies.length > 1
                ? `<button type="button" class="text-link" style="color:var(--coral-alert);font-size:0.78rem;" data-remove-baby="${idx}">Quitar</button>`
                : ''
            }
          </div>
          <div class="grid-2">
            <div class="field-group">
              <label class="tiny" style="font-weight:700;">Nombre / apodo ${babies.length === 1 ? '(opcional)' : '*'}</label>
              <input class="input" type="text" data-baby-name="${idx}" value="${escapeHtml(b.name)}" placeholder="Ej. Mateo" style="background:var(--white);" />
            </div>
            <div class="field-group">
              <label class="tiny" style="font-weight:700;">Fecha de nacimiento *</label>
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

function renderTermsModal() {
  if (!draftForm.showTermsModal) return '';
  return `
    <div class="modal-backdrop">
      <div class="modal-card">
        <div class="row" style="margin-bottom:12px;">
          <span class="pill pill-lavender" style="padding:8px;"><span class="material-symbols-rounded" style="font-size:20px;">gavel</span></span>
          <h3 style="margin:0;font-size:1.1rem;">Normativas de la Comunidad y Uso Correcto</h3>
        </div>
        <p class="muted" style="margin-top:0;">Antes de continuar en Wawitapp, revisa y confirma estas normas esenciales:</p>
        <div class="stack-sm">
          ${COMMUNITY_RULES.map(
            (r) => `
            <div class="card" style="background:var(--bg);padding:12px;box-shadow:none;">
              <div class="row" style="align-items:flex-start;">
                <span class="material-symbols-rounded" style="color:var(--lavender-dark);font-size:19px;margin-top:2px;">${r.icon}</span>
                <div>
                  <div style="font-weight:700;font-size:0.86rem;">${escapeHtml(r.title)}</div>
                  <div class="tiny" style="margin-top:3px;line-height:1.45;">${escapeHtml(r.description)}</div>
                </div>
              </div>
            </div>
          `
          ).join('')}
        </div>
        <div class="card-lavender" style="padding:12px;border-radius:14px;margin-top:12px;font-size:0.85rem;font-weight:600;">
          ¿Estás de acuerdo en aceptar y cumplir las normativas de la comunidad y uso correcto de Wawitapp?
        </div>
        <p class="tiny" style="margin:10px 0 0;text-align:center;">
          Consulta también nuestra <a href="./privacidad.html" target="_blank" rel="noopener" class="text-link">Política de Privacidad</a> y las <a href="./condiciones.html" target="_blank" rel="noopener" class="text-link">Condiciones del Servicio</a>.
        </p>
        <div class="row-between" style="margin-top:16px;justify-content:flex-end;">
          <button type="button" class="btn btn-text-danger" id="decline-terms-btn">No acepto</button>
          <button type="button" class="btn btn-deep" id="accept-terms-btn">Sí, acepto</button>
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
      <span class="pill pill-lavender">Acceso a Wawitapp</span>
      <button type="button" class="icon-btn" id="close-auth-modal-btn" aria-label="Volver a la portada">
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
          <h2 style="margin:0 0 4px;">Confirma tu correo</h2>
          <p class="muted" style="margin:0;">Enviamos un código de 6 dígitos a <strong>${escapeHtml(state.pendingOtpEmail)}</strong>.</p>
        </div>
        ${renderAuthErrorBanner()}
        ${draftForm.authInfo ? `<div class="info-banner"><span class="material-symbols-rounded">info</span><span>${escapeHtml(draftForm.authInfo)}</span></div>` : ''}
        <form id="otp-verify-form" class="stack-md">
          <div class="field-group">
            <label class="field-label">Código de verificación</label>
            <input class="input" type="text" id="otp-code-input" maxlength="8" placeholder="Ej. 123456" value="${escapeHtml(draftForm.otpCode)}" required />
          </div>
          <button type="submit" class="btn btn-deep" style="width:100%;" ${draftForm.busy ? 'disabled' : ''}>
            ${draftForm.busy ? 'Verificando...' : 'Confirmar y entrar'}
          </button>
        </form>
        <div class="row-between">
          <button type="button" class="text-link" id="resend-otp-btn">Reenviar código</button>
          <button type="button" class="text-link" style="color:var(--gray);" id="back-to-login-btn">Volver a iniciar sesión</button>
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
          <span class="pill pill-lavender" style="margin-bottom:8px;">Último paso para entrar</span>
          <h2 style="margin:0 0 4px;">Completa tu hogar y bebés</h2>
          <p class="muted" style="margin:0;">Registra entre 1 y ${MAX_FAMILY_BABIES} bebés o únete a un hogar existente.</p>
        </div>
        ${renderAuthErrorBanner()}
        <form id="complete-profile-form" class="stack-md">
          <div class="field-group">
            <label class="field-label">Tu nombre completo</label>
            <input class="input" type="text" id="cp-name" value="${escapeHtml(draftForm.fullName)}" placeholder="Ej. Sofía Morales" required />
          </div>

          <div class="row" style="gap:8px;flex-wrap:wrap;">
            <button type="button" class="chip ${!isJoin ? 'active' : ''}" data-join-mode="create">Crear nuevo hogar</button>
            <button type="button" class="chip ${isJoin ? 'active' : ''}" data-join-mode="join">Unirme con su código (cuenta compartida)</button>
          </div>

          ${
            isJoin
              ? `<div class="field-group">
                   <label class="field-label">Código compartido de tu pareja</label>
                   <input class="input" type="text" id="cp-invite" value="${escapeHtml(draftForm.inviteCode)}" placeholder="Ej. WAWI-7K3P" required />
                 </div>`
              : `<div class="field-group">
                   <label class="field-label">Ciudad o distrito de residencia</label>
                   <div class="city-autocomplete-wrap">
                     <input class="input" type="text" id="cp-city" value="${escapeHtml(draftForm.manualLocation)}" placeholder="Escribe y selecciona tu ciudad (ej. Miraflores, Lima)" autocomplete="off" required />
                     <div class="city-suggestions" id="cp-city-list" hidden></div>
                   </div>
                 </div>
                 ${renderBabyBuilder()}`
          }

          <button type="submit" class="btn btn-deep" style="width:100%;" ${draftForm.busy ? 'disabled' : ''}>
            ${draftForm.busy ? 'Guardando...' : 'Guardar y entrar a Wawitapp'}
          </button>
        </form>
        <div style="text-align:center;">
          <button type="button" class="btn btn-text-danger" id="cp-logout-btn">No registrar bebé ahora (cerrar sesión)</button>
        </div>
      </div>
    `;
  }

  if (mode === 'forgot') {
    return `
      <div class="stack-md">
        ${renderAuthModalCloseBar()}
        <div class="row-between">
          <h2 style="margin:0;">Recuperar contraseña</h2>
          <button type="button" class="text-link" id="go-login-btn">Volver</button>
        </div>
        ${renderAuthErrorBanner()}
        ${draftForm.authInfo ? `<div class="info-banner"><span class="material-symbols-rounded">info</span><span>${escapeHtml(draftForm.authInfo)}</span></div>` : ''}
        <form id="forgot-form" class="stack-md">
          <div class="field-group">
            <label class="field-label">Correo registrado</label>
            <input class="input" type="email" id="fg-email" value="${escapeHtml(draftForm.recoveryEmail)}" placeholder="tu@correo.com" required />
          </div>
          ${
            draftForm.recoveryOtpSent
              ? `<div class="field-group">
                   <label class="field-label">Código OTP de 6 dígitos</label>
                   <input class="input" type="text" id="fg-otp" value="${escapeHtml(draftForm.recoveryOtp)}" placeholder="123456" required />
                 </div>
                 <div class="field-group">
                   <label class="field-label">Nueva contraseña</label>
                   <input class="input" type="password" id="fg-pass" value="${escapeHtml(draftForm.recoveryNewPass)}" placeholder="Mínimo 6 caracteres" required />
                 </div>`
              : ''
          }
          <button type="submit" class="btn btn-deep" style="width:100%;" ${draftForm.busy ? 'disabled' : ''}>
            ${draftForm.recoveryOtpSent ? 'Actualizar contraseña' : 'Enviar código de recuperación'}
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
            <h2 style="margin:0;">Crear cuenta en Wawitapp</h2>
            <p class="muted" style="margin:2px 0 0;">Tu misma cuenta sirve tanto en Android como en Web.</p>
          </div>
          <button type="button" class="text-link" id="go-login-btn">Ya tengo cuenta</button>
        </div>

        ${renderAuthErrorBanner()}

        <button type="button" class="btn-google" id="google-auth-btn">
          ${googleLogoSvg()}
          <span>Continuar con Google</span>
        </button>

        <div class="divider-row">
          <div class="line"></div><span>o con tu correo</span><div class="line"></div>
        </div>

        <form id="register-form" class="stack-md">
          <div class="field-group">
            <label class="field-label">Nombre y apellido</label>
            <input class="input" type="text" id="reg-name" value="${escapeHtml(draftForm.fullName)}" placeholder="Ej. Laura Gómez" required />
          </div>
          <div class="field-group">
            <label class="field-label">Correo electrónico</label>
            <input class="input" type="email" id="reg-email" value="${escapeHtml(draftForm.email)}" placeholder="nombre@correo.com" required />
            ${emailInvalid ? `<span class="tiny" style="color:var(--coral-alert);font-weight:600;">Formato de correo inválido (ej. nombre@gmail.com).</span>` : ''}
          </div>
          <div class="field-group">
            <label class="field-label">Contraseña (mínimo 6 caracteres)</label>
            <input class="input" type="password" id="reg-pass" value="${escapeHtml(draftForm.password)}" placeholder="••••••••" required />
          </div>

          <div class="row" style="gap:8px;flex-wrap:wrap;">
            <button type="button" class="chip ${!isJoin ? 'active' : ''}" data-join-mode="create">Crear hogar nuevo</button>
            <button type="button" class="chip ${isJoin ? 'active' : ''}" data-join-mode="join">Unirme con su código (cuenta compartida)</button>
          </div>

          ${
            isJoin
              ? `<div class="field-group">
                   <label class="field-label">Código de invitación familiar</label>
                   <input class="input" type="text" id="reg-invite" value="${escapeHtml(draftForm.inviteCode)}" placeholder="Ej. WAWI-7K3P" required />
                 </div>`
              : `<div class="field-group">
                   <label class="field-label">Ciudad o distrito de residencia</label>
                   <div class="city-autocomplete-wrap">
                     <input class="input" type="text" id="reg-city" value="${escapeHtml(draftForm.manualLocation)}" placeholder="Escribe y elige tu ciudad (ej. Centro, Madrid)" autocomplete="off" required />
                     <div class="city-suggestions" id="reg-city-list" hidden></div>
                   </div>
                 </div>
                 ${renderBabyBuilder()}`
          }

          <label class="row" style="align-items:flex-start;cursor:pointer;background:var(--soft-lavender-elevated);padding:11px;border-radius:14px;border:1px solid var(--border-lavender);">
            <input type="checkbox" id="reg-terms-check" ${draftForm.termsAccepted ? 'checked' : ''} style="margin-top:3px;accent-color:var(--lavender-dark);" />
            <span style="font-size:0.82rem;line-height:1.4;">
              Confirmo que soy <strong>padre/madre/apoderado</strong> y acepto las
              <span style="color:var(--lavender-dark);font-weight:700;text-decoration:underline;">normativas de la comunidad</span>
            </span>
          </label>

          <button type="submit" class="btn btn-deep" style="width:100%;" ${draftForm.busy ? 'disabled' : ''}>
            ${draftForm.busy ? 'Creando cuenta...' : 'Crear cuenta y entrar'}
          </button>
          <p class="tiny" style="margin:0;text-align:center;line-height:1.5;">
            Al registrarte aceptas nuestra <a href="./privacidad.html" class="text-link">Política de Privacidad</a> y las <a href="./condiciones.html" class="text-link">Condiciones del Servicio</a>.
          </p>
        </form>
      </div>
    `;
  }

  return `
    <div class="stack-md">
      ${renderAuthModalCloseBar()}
      <div>
        <h2 style="margin:0 0 4px;">Iniciar sesión en Wawitapp</h2>
        <p class="muted" style="margin:0;">Accede a tu comunidad, donaciones, foros y mensajes en línea.</p>
      </div>

      ${renderAuthErrorBanner()}

      <button type="button" class="btn-google" id="google-auth-btn">
        ${googleLogoSvg()}
        <span>Continuar con Google</span>
      </button>

      <div class="divider-row">
        <div class="line"></div><span>o con correo y contraseña</span><div class="line"></div>
      </div>

      <form id="login-form" class="stack-md">
        <div class="field-group">
          <label class="field-label">Correo electrónico</label>
          <input class="input" type="email" id="login-email" value="${escapeHtml(draftForm.email)}" placeholder="tu@correo.com" required />
        </div>
        <div class="field-group">
          <label class="field-label">Contraseña</label>
          <input class="input" type="password" id="login-pass" value="${escapeHtml(draftForm.password)}" placeholder="••••••••" required />
        </div>
        <div class="row-between">
          <button type="button" class="text-link" id="go-forgot-btn">¿Olvidaste tu contraseña?</button>
          <button type="button" class="text-link" id="go-register-btn">Crear cuenta</button>
        </div>
        <button type="submit" class="btn btn-deep" style="width:100%;" ${draftForm.busy ? 'disabled' : ''}>
          ${draftForm.busy ? 'Ingresando...' : 'Entrar a Wawitapp'}
        </button>
      </form>
      <p class="tiny" style="margin:0;text-align:center;line-height:1.5;">
        Al continuar aceptas nuestra <a href="./privacidad.html" class="text-link">Política de Privacidad</a> y las <a href="./condiciones.html" class="text-link">Condiciones del Servicio</a>.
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

  return `
    <div class="landing-page" id="top">
      <header class="landing-nav">
        <div class="landing-nav-inner">
          <a href="#top" class="row" style="text-decoration:none;color:inherit;">
            <img src="./assets/wawitapp_isotype.png" alt="Logotipo de Wawitapp" style="width:40px;height:40px;border-radius:12px;" />
            <div>
              <div class="brand-title">Wawitapp</div>
              <div class="brand-sub">Comunidad 0 a 3 años</div>
            </div>
          </a>
          <nav class="row-wrap" aria-label="Navegación pública" style="gap:12px;">
            <a href="#como-funciona" class="text-link landing-nav-anchor" style="color:var(--charcoal);">Funciones</a>
            <a href="#foros-salud" class="text-link landing-nav-anchor" style="color:var(--charcoal);">Foros y Salud</a>
            <a href="#uso-google" class="text-link landing-nav-anchor" style="color:var(--charcoal);">Google OAuth</a>
            <a href="./privacidad.html" class="text-link">Política de Privacidad</a>
            <a href="./condiciones.html" class="text-link">Condiciones del Servicio</a>
            <button type="button" class="btn btn-outline btn-sm" id="landing-login-btn">Continuar con Google / Iniciar sesión</button>
            <button type="button" class="btn btn-deep btn-sm" id="landing-register-btn">Crear cuenta</button>
          </nav>
        </div>
      </header>

      <main>
        <section class="landing-section">
          ${landingBannerHtml ? `<div style="margin-bottom:18px;">${landingBannerHtml}</div>` : ''}
          <div class="hero-grid">
            <div>
              <span class="pill pill-lavender">Red solidaria 100 % gratuita · App Android y Web</span>
              <h1 class="hero-headline">Wawitapp: crianza acompañada para bebés de 0 a 3 años.</h1>
              <p style="font-size:1.03rem;color:var(--gray);line-height:1.65;margin:0 0 22px;">
                Red social solidaria y gratuita para madres, padres y apoderados de bebés de 0 a 36 meses. Regala y recibe artículos de bebé sin compraventa ni fines de lucro, comparte experiencias en tu ciudad sin exponer domicilios exactos, consulta foros prácticos y coordina entregas por chat privado.
              </p>
              <div class="row-wrap" style="gap:12px;">
                <button type="button" class="btn btn-deep" style="padding:13px 22px;" id="hero-start-btn">
                  <span class="material-symbols-rounded" style="font-size:19px;">login</span>
                  Continuar con Google / Iniciar sesión
                </button>
                <button type="button" class="btn btn-soft" style="padding:13px 22px;" id="hero-register-btn">Crear cuenta familiar</button>
                <a href="${APK_LATEST_URL}" target="_blank" rel="noopener" class="btn btn-outline" style="padding:12px 20px;">
                  <span class="material-symbols-rounded" style="font-size:18px;">android</span>
                  Descargar APK Android
                </a>
              </div>
              <div class="row-wrap" style="margin-top:20px;gap:10px;">
                <span class="pill pill-green">Sin rastreo GPS</span>
                <span class="pill pill-lavender">1 a 5 bebés y hogar compartido</span>
                <span class="pill pill-amber">Regla solidaria 0–36 meses</span>
              </div>
            </div>

            <div class="hero-photo-frame">
              <img src="./assets/about_hero_parents_baby.jpg" alt="Madres, padres y bebés en Wawitapp" />
            </div>
          </div>
        </section>

        <section class="landing-section" id="como-funciona">
          <div style="text-align:center;max-width:720px;margin:0 auto 26px;">
            <h2 style="margin:0 0 8px;font-size:1.75rem;">Mismas funciones que la aplicación móvil de Wawitapp</h2>
            <p class="muted" style="margin:0;">Sincronizado en tiempo real con la app Android mediante tu misma cuenta.</p>
          </div>

          <div class="grid-3">
            <article class="card stack-sm">
              <img src="./assets/about_sharing_donations.jpg" alt="Donaciones solidarias de artículos para bebé" style="border-radius:14px;aspect-ratio:16/10;object-fit:cover;" />
              <span class="pill pill-lavender" style="align-self:flex-start;">Donaciones 100 % gratuitas</span>
              <h3 style="margin:2px 0;">Artículos de bebé sin fines de lucro</h3>
              <p class="muted" style="margin:0;line-height:1.55;">
                Publica y solicita donaciones en categorías de <strong>Pañales</strong>, <strong>Ropa</strong>, <strong>Juguetes</strong>, <strong>Cuna/Carritos</strong> y <strong>Otros</strong>, con aceptación directa y republicación. Prohibida toda venta o cobro.
              </p>
            </article>

            <article class="card stack-sm">
              <img src="./assets/about_community_growth.jpg" alt="Comunidad local y amistades en Wawitapp" style="border-radius:14px;aspect-ratio:16/10;object-fit:cover;" />
              <span class="pill pill-lavender" style="align-self:flex-start;">Comunidad local sin GPS</span>
              <h3 style="margin:2px 0;">Muro, amistades y hogar compartido</h3>
              <p class="muted" style="margin:0;line-height:1.55;">
                Elige ciudad desde catálogo sin exponer domicilios exactos. Filtra por <strong>Toda la comunidad</strong> o <strong>Solo amistades</strong>, ordena comentarios y vincula a tu pareja mediante código de hogar con hasta 5 bebés.
              </p>
            </article>

            <article class="card stack-sm">
              <img src="./assets/baby_stage_infant.jpg" alt="Etapas de crecimiento de 0 a 36 meses y chat privado" style="border-radius:14px;aspect-ratio:16/10;object-fit:cover;" />
              <span class="pill pill-green" style="align-self:flex-start;">0 a 36 meses y Chat privado</span>
              <h3 style="margin:2px 0;">Modo Activo, Histórico y entregas</h3>
              <p class="muted" style="margin:0;line-height:1.55;">
                Familias con bebés menores de 36 meses acceden en <strong>Modo Activo</strong> para solicitar donaciones; desde los 36 meses pasan a <strong>Modo Histórico</strong> para seguir donando y aconsejando. Coordina entregas en mano por chat privado con filtros de <em>Todos</em>, <em>Amistades</em> y <em>Entregas</em>.
              </p>
            </article>
          </div>
        </section>

        <section class="landing-section" id="foros-salud">
          <div class="row-between" style="margin-bottom:18px;flex-wrap:wrap;gap:12px;">
            <div>
              <h2 style="margin:0 0 4px;">Foros temáticos y recursos en tu perfil</h2>
              <p class="muted" style="margin:0;">Cuatro categorías prácticas de la app móvil con temas curados, respuestas ordenables y guardado en perfil.</p>
            </div>
            <button type="button" class="btn btn-deep btn-sm" id="explore-forums-auth-btn">Entrar a leer los foros</button>
          </div>

          <div class="grid-2">
            ${FORUM_CATEGORIES.map(
              (cat) => `
              <div class="forum-category-card" data-landing-auth="true">
                <div class="row-between">
                  <span style="font-size:28px;">${cat.emoji}</span>
                  <span class="pill pill-lavender" style="background:var(--lavender);color:var(--white);">5+ temas</span>
                </div>
                <div>
                  <div style="font-weight:800;font-size:1rem;">${escapeHtml(cat.title)}</div>
                  <div class="muted" style="margin-top:4px;">${escapeHtml(cat.description)}</div>
                </div>
              </div>
            `
            ).join('')}
          </div>

          <div class="card-lavender" style="padding:16px;border-radius:16px;margin-top:16px;">
            <div style="font-weight:700;font-size:0.95rem;margin-bottom:4px;">Perfil familiar sincronizado</div>
            <p class="muted" style="margin:0;color:var(--charcoal);line-height:1.55;">
              Desde <strong>Mi Perfil</strong> gestionas tus <strong>Recetas fijadas</strong>, <strong>Hilos favoritos</strong>, <strong>Mis amistades</strong>, <strong>Mis donaciones</strong>, tu <strong>Hogar y Pareja</strong> y notificaciones en tiempo real.
            </p>
          </div>
        </section>

        <section class="landing-section" id="uso-google">
          <div class="card stack-md" style="padding:26px;">
            <div>
              <span class="pill pill-lavender" style="margin-bottom:8px;">Transparencia y seguridad OAuth</span>
              <h2 style="margin:0 0 6px;font-size:1.55rem;">Uso del inicio de sesión con Google</h2>
              <p class="muted" style="margin:0;line-height:1.65;">
                Al pulsar <strong>Continuar con Google</strong>, Wawitapp solicita únicamente los permisos básicos <code>openid</code>, <code>email</code> y <code>profile</code> (nombre completo, dirección de correo electrónico y foto de perfil) mediante <strong>Supabase Auth</strong>, con el único fin de crear tu cuenta, autenticar tu identidad y sincronizar tu perfil familiar entre la versión web y la aplicación Android.
              </p>
            </div>
            <div class="card-lavender" style="padding:14px;border-radius:14px;font-size:0.9rem;line-height:1.6;">
              Wawitapp <strong>no accede</strong> a tus correos de Gmail, contactos ni archivos personales, y nunca vende ni comparte los datos de tu cuenta Google con terceros. Puedes consultar los detalles completos en nuestra <a href="./privacidad.html" class="text-link">Política de Privacidad</a> y <a href="./condiciones.html" class="text-link">Condiciones del Servicio</a>.
            </div>
            <div class="row-wrap" style="gap:10px;">
              <button type="button" class="btn btn-deep btn-sm" id="google-section-login-btn">Continuar con Google / Iniciar sesión</button>
              <a href="./privacidad.html" class="btn btn-outline btn-sm">Política de Privacidad</a>
              <a href="./condiciones.html" class="btn btn-outline btn-sm">Condiciones del Servicio</a>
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
      <p class="muted" style="margin:0 0 8px;"><strong>Wawitapp</strong> · Desarrollado por Robirabs · Comunidad solidaria sin fines de lucro</p>
      <div class="row" style="justify-content:center;gap:16px;flex-wrap:wrap;">
        <a href="./privacidad.html" class="text-link">Política de Privacidad</a>
        <a href="./condiciones.html" class="text-link">Condiciones del Servicio</a>
        <a href="mailto:${CONTACT_EMAIL}" class="text-link">${CONTACT_EMAIL}</a>
        <a href="${GITHUB_REPO_URL}" target="_blank" rel="noopener" class="text-link">Código en GitHub</a>
        <a href="${APK_LATEST_URL}" target="_blank" rel="noopener" class="text-link">Último APK Android</a>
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

  // Shared join mode chips
  container.querySelectorAll('[data-join-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draftForm.joinMode = btn.getAttribute('data-join-mode');
      draftForm.authError = null;
      patchState({});
    });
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

  container.querySelector('#reg-terms-check')?.addEventListener('change', (e) => {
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
      draftForm.authError = 'Debes aceptar las normativas de la comunidad y uso correcto para continuar.';
      draftForm.showTermsModal = true;
      patchState({});
      return;
    }
    draftForm.busy = true;
    draftForm.authError = null;
    patchState({});
    try {
      await signUpWithEmail({
        fullName: draftForm.fullName,
        email: draftForm.email,
        password: draftForm.password,
        manualLocation: draftForm.manualLocation,
        babies: draftForm.joinMode === 'join' ? [] : draftForm.babies,
        inviteCode: draftForm.joinMode === 'join' ? draftForm.inviteCode : '',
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
      await completeUserProfile({
        fullName: draftForm.fullName,
        manualLocation: draftForm.manualLocation,
        babies: draftForm.joinMode === 'join' ? [] : draftForm.babies,
        inviteCode: draftForm.joinMode === 'join' ? draftForm.inviteCode : '',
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
      draftForm.authInfo = 'Te enviamos un nuevo código de confirmación.';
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
        draftForm.authInfo = 'Código enviado a tu correo.';
      } else {
        draftForm.recoveryOtp = container.querySelector('#fg-otp').value;
        draftForm.recoveryNewPass = container.querySelector('#fg-pass').value;
        await verifyRecoveryOtpAndSetPassword(
          draftForm.recoveryEmail,
          draftForm.recoveryOtp,
          draftForm.recoveryNewPass
        );
        showToast('Contraseña actualizada con éxito.');
      }
    } catch (err) {
      draftForm.authError = err.message;
    } finally {
      draftForm.busy = false;
      patchState({});
    }
  });
}
