import {
  acceptDonationRequest,
  deleteDonation,
  leaveCurrentFamily,
  republishDonation,
  signOut,
  togglePinThread,
  updateFamilyAndProfile,
} from '../api.js';
import { APK_LATEST_URL, GITHUB_REPO_URL } from '../config.js';
import { MAX_FAMILY_BABIES } from '../constants.js';
import { getLanguage, localizeDonationCategory, tr } from '../i18n.js';
import { closeModal, openModal, patchState, showToast, state } from '../state.js';
import { bindCityAutocomplete, renderAvatar } from '../ui.js';
import {
  escapeHtml,
  formatBabyElapsedMessage,
  formatBirthDateDisplay,
  isBlockedTarget,
  isHistoricalMode,
  normalizeFamilyBabies,
  resolveMilestoneStage,
} from '../utils.js';

function getProfileBabies() {
  const user = state.currentUser;
  const raw = state.myFamily?.babies?.length ? state.myFamily.babies : [];
  return normalizeFamilyBabies(raw, user.baby_birth_date);
}

function renderActivityDrawer(activeTab, pinnedRecipes, favoriteThreads, myDonations) {
  if (!activeTab) return '';
  if (activeTab === 'RECIPES' || activeTab === 'FAVORITE_THREADS') {
    const isRecipes = activeTab === 'RECIPES';
    const items = isRecipes ? pinnedRecipes : favoriteThreads;
    return `
      <div class="card stack-sm">
        ${
          items.length === 0
            ? `<div class="muted" style="text-align:center;padding:10px;">
                 ${isRecipes ? tr('Fija tus recetas favoritas desde Foros.', 'Pin your favorite recipes from Forums.') : tr('Fija tus hilos favoritos desde Foros.', 'Save your favorite threads from Forums.')}
               </div>`
            : items
                .map(
                  (t, idx) => `
                ${idx > 0 ? '<div class="divider"></div>' : ''}
                <div class="row-between" style="cursor:pointer;" data-jump-forum-thread="${escapeHtml(t.id)}">
                  <div class="row" style="min-width:0;flex:1;">
                    <span class="pill pill-lavender" style="padding:7px;">
                      <span class="material-symbols-rounded" style="font-size:17px;">${isRecipes ? 'bookmark' : 'star'}</span>
                    </span>
                    <div style="min-width:0;">
                      <div style="font-weight:700;font-size:0.9rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(t.title)}</div>
                      <div class="tiny">${tr('Por', 'By')} ${escapeHtml(t.author_name)}</div>
                    </div>
                  </div>
                  <button type="button" class="icon-btn" title="${tr('Quitar', 'Remove')}" data-profile-unpin="${escapeHtml(t.id)}">
                    <span class="material-symbols-rounded" style="font-size:17px;">close</span>
                  </button>
                </div>
              `
                )
                .join('')
        }
      </div>
    `;
  }

  return `
    <div class="card stack-sm">
      ${
        myDonations.length === 0
          ? `<div class="muted" style="text-align:center;padding:10px;">${tr('Aún no has publicado donaciones.', 'You have not published any donations yet.')}</div>`
          : myDonations
              .map((don, idx) => {
                const available = don.status === 'AVAILABLE' && (don.quantity || 1) > 0;
                const pendingReqs = state.donationRequests
                  .filter((r) => !isBlockedTarget(r.requester_id, r.requester_family_id, state.blockedUserIds, state.blockedFamilyIds))
                  .filter((r) => r.donation_id === don.id && r.status === 'PENDING');
                return `
                  ${idx > 0 ? '<div class="divider"></div>' : ''}
                  <div class="stack-sm">
                    <div class="row-between" style="flex-wrap:wrap;">
                      <div style="min-width:0;flex:1;">
                        <div style="font-weight:700;font-size:0.92rem;">${escapeHtml(don.title)}</div>
                        <div class="tiny">${escapeHtml(localizeDonationCategory(don.category))} · ${escapeHtml(don.manual_location)}</div>
                      </div>
                      <div class="row" style="gap:6px;">
                        <span class="pill ${available ? 'pill-green' : 'pill-lavender'}">
                          ${
                            available
                              ? don.quantity > 1
                                ? `${tr('Activa', 'Active')} · ${don.quantity}`
                                : tr('Activa', 'Active')
                              : tr('Entregada', 'Delivered')
                          }
                        </span>
                        <button type="button" class="icon-btn" style="color:var(--coral-alert);" title="${tr('Eliminar del historial', 'Remove from history')}" data-prof-del-don="${escapeHtml(don.id)}">
                          <span class="material-symbols-rounded" style="font-size:18px;">delete_outline</span>
                        </button>
                      </div>
                    </div>

                    ${
                      !available
                        ? `<div class="row" style="justify-content:flex-end;">
                             <button type="button" class="btn btn-soft btn-sm" data-prof-republish="${escapeHtml(don.id)}">
                               <span class="material-symbols-rounded" style="font-size:15px;">refresh</span>
                               ${tr('Volver a publicar', 'Republish')}
                             </button>
                           </div>`
                        : ''
                    }

                    ${
                      available && pendingReqs.length
                        ? pendingReqs
                            .map(
                              (req) => `
                          <div class="card card-lavender row-between" style="padding:8px 12px;flex-wrap:wrap;">
                            <span style="font-size:0.83rem;font-weight:600;">${tr('Solicitud de', 'Request from')} ${escapeHtml(req.requester_name || tr('Familia', 'Family'))}</span>
                            <button type="button" class="btn btn-deep btn-sm" style="flex-shrink:0;min-width:110px;" data-prof-accept-req="${escapeHtml(don.id)}" data-req-id="${escapeHtml(req.id)}" data-requester-id="${escapeHtml(req.requester_id)}">
                              ${tr('Aceptar solicitud', 'Accept request')}
                            </button>
                          </div>
                        `
                            )
                            .join('')
                        : ''
                    }
                  </div>
                `;
              })
              .join('')
      }
    </div>
  `;
}

export function renderProfileView() {
  const user = state.currentUser;
  const babies = getProfileBabies();
  const isHistorical = isHistoricalMode(user.baby_birth_date);
  const currentLang = getLanguage();

  const pinnedRecipes = state.threads.filter((t) => t.isPinnedToProfile && t.isRecipeThread);
  const favoriteThreads = state.threads.filter((t) => t.isPinnedToProfile && !t.isRecipeThread);
  const visibleFriends = state.friendFamilies.filter(
    (f) => !isBlockedTarget(null, f.family_id, state.blockedUserIds, state.blockedFamilyIds)
  );
  const myDonations = state.donations.filter(
    (d) => d.donor_id === user.id || (user.family_id && d.family_id === user.family_id)
  );
  const tab = state.profileActivityTab;

  const partnerNames = state.householdMembers
    .filter((m) => m.id !== user.id)
    .map((m) => m.full_name)
    .join(', ');
  const householdSubtitle = partnerNames
    ? `${state.myFamily?.family_name || tr('Hogar', 'Household')} · ${tr('Con', 'With')} ${partnerNames}`
    : tr('Invita a tu pareja a tu cuenta compartida', 'Invite your partner to your shared household');

  return `
    <div class="stack-md">
      <!-- Profile Summary Card -->
      <div class="card row-between" style="flex-wrap:wrap;background:linear-gradient(135deg, var(--soft-lavender-elevated) 0%, #FFFFFF 100%);">
        <div class="row" style="gap:14px;">
          ${renderAvatar(user.full_name, user.avatar_url, 'avatar-lg')}
          <div>
            <div class="row" style="gap:8px;flex-wrap:wrap;">
              <h2 style="margin:0;font-size:1.25rem;">${escapeHtml(user.full_name)}</h2>
              <span class="pill ${isHistorical ? 'pill-amber' : 'pill-green'}">
                ${isHistorical ? tr('Modo Histórico', 'Historical Mode') : tr('Modo Activo', 'Active Mode')}
              </span>
            </div>
            <div class="muted" style="margin-top:3px;">📍 ${escapeHtml(user.manual_location)} · ${escapeHtml(user.email)}</div>
          </div>
        </div>
        <button type="button" class="btn btn-soft btn-sm" id="open-edit-profile-btn">
          <span class="material-symbols-rounded" style="font-size:17px;">edit</span>
          ${tr('Editar perfil y bebés', 'Edit profile & babies')}
        </button>
      </div>

      <!-- Multi-Baby Evolution Card -->
      <div class="card stack-sm">
        <div class="row-between">
          <h3 style="margin:0;font-size:1rem;">👶 ${babies.length === 1 ? tr('Crecimiento de tu bebé', "Your baby's growth") : tr(`Crecimiento de tus ${babies.length} bebés`, `Growth of your ${babies.length} babies`)}</h3>
          <span class="tiny">${babies.length}/${MAX_FAMILY_BABIES} ${tr('registrados', 'registered')}</span>
        </div>
        ${babies
          .map((baby) => {
            const stage = resolveMilestoneStage(baby.birth_date);
            const msg = formatBabyElapsedMessage(baby.birth_date, baby.name);
            return `
              <div class="baby-stage-banner ${stage.isHistorical ? 'historical' : ''}">
                <img class="baby-stage-img" src="${stage.image}" alt="${escapeHtml(stage.badge)}" />
                <div style="flex:1;min-width:0;" class="stack-sm">
                  <div class="row-between" style="flex-wrap:wrap;align-items:flex-start;gap:6px;">
                    <strong style="font-size:0.95rem;min-width:0;flex:1;">${escapeHtml(msg)}</strong>
                    <span class="pill ${stage.isHistorical ? 'pill-amber' : 'pill-lavender'}" style="flex-shrink:0;">${escapeHtml(stage.badge)}</span>
                  </div>
                  <div class="tiny">${tr('Nacimiento:', 'Birth date:')} ${escapeHtml(formatBirthDateDisplay(baby.birth_date))} · ${escapeHtml(stage.subtitle)}</div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width:${stage.progress}%;${stage.isHistorical ? 'background:var(--amber-text);' : ''}"></div>
                  </div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>

      <!-- 2x2 Quick Dashboard (Row 1 + inline drawer, Row 2 + inline drawer) -->
      <div class="stack-sm">
        <div class="grid-2">
          <button type="button" class="dashboard-tile ${tab === 'RECIPES' ? 'selected' : ''}" data-profile-tile="RECIPES">
            <div class="row">
              <span class="pill pill-lavender" style="padding:8px;"><span class="material-symbols-rounded" style="font-size:18px;">bookmark</span></span>
              <span style="font-weight:700;font-size:0.9rem;">${tr('Recetas fijadas', 'Pinned recipes')}</span>
            </div>
            <div class="row" style="gap:4px;">
              <span class="pill pill-lavender">${pinnedRecipes.length}</span>
              <span class="material-symbols-rounded" style="font-size:18px;color:var(--gray);">${tab === 'RECIPES' ? 'expand_less' : 'expand_more'}</span>
            </div>
          </button>

          <button type="button" class="dashboard-tile ${tab === 'FAVORITE_THREADS' ? 'selected' : ''}" data-profile-tile="FAVORITE_THREADS">
            <div class="row">
              <span class="pill pill-lavender" style="padding:8px;"><span class="material-symbols-rounded" style="font-size:18px;">star</span></span>
              <span style="font-weight:700;font-size:0.9rem;">${tr('Hilos favoritos', 'Favorite threads')}</span>
            </div>
            <div class="row" style="gap:4px;">
              <span class="pill pill-lavender">${favoriteThreads.length}</span>
              <span class="material-symbols-rounded" style="font-size:18px;color:var(--gray);">${tab === 'FAVORITE_THREADS' ? 'expand_less' : 'expand_more'}</span>
            </div>
          </button>
        </div>

        ${tab === 'RECIPES' || tab === 'FAVORITE_THREADS' ? renderActivityDrawer(tab, pinnedRecipes, favoriteThreads, myDonations) : ''}

        <div class="grid-2">
          <button type="button" class="dashboard-tile" id="profile-open-friends-btn">
            <div class="row">
              <span class="pill pill-lavender" style="padding:8px;"><span class="material-symbols-rounded" style="font-size:18px;">group</span></span>
              <span style="font-weight:700;font-size:0.9rem;">${tr('Mis amistades', 'My friends')}</span>
            </div>
            <div class="row" style="gap:4px;">
              <span class="pill pill-lavender">${visibleFriends.length}</span>
              <span class="material-symbols-rounded" style="font-size:18px;color:var(--gray);">chevron_right</span>
            </div>
          </button>

          <button type="button" class="dashboard-tile ${tab === 'DONATIONS' ? 'selected' : ''}" data-profile-tile="DONATIONS">
            <div class="row">
              <span class="pill pill-lavender" style="padding:8px;"><span class="material-symbols-rounded" style="font-size:18px;">volunteer_activism</span></span>
              <span style="font-weight:700;font-size:0.9rem;">${tr('Mis donaciones', 'My donations')}</span>
            </div>
            <div class="row" style="gap:4px;">
              <span class="pill pill-lavender">${myDonations.length}</span>
              <span class="material-symbols-rounded" style="font-size:18px;color:var(--gray);">${tab === 'DONATIONS' ? 'expand_less' : 'expand_more'}</span>
            </div>
          </button>
        </div>

        ${tab === 'DONATIONS' ? renderActivityDrawer(tab, pinnedRecipes, favoriteThreads, myDonations) : ''}
      </div>

      <!-- Account Settings Block -->
      <div class="card" style="padding:6px 14px;">
        <button type="button" class="dropdown-item row-between" style="padding:12px 4px;" id="open-household-modal-btn">
          <div class="row">
            <span class="pill pill-lavender" style="padding:8px;"><span class="material-symbols-rounded" style="font-size:18px;">home</span></span>
            <div>
              <div style="font-weight:700;font-size:0.94rem;">${tr('Hogar y Pareja', 'Household & Partner')}</div>
              <div class="tiny">${escapeHtml(householdSubtitle)}</div>
            </div>
          </div>
          <span class="material-symbols-rounded" style="color:var(--gray);">chevron_right</span>
        </button>

        <div class="divider"></div>

        <button type="button" class="dropdown-item row-between" style="padding:12px 4px;" id="open-language-modal-btn">
          <div class="row">
            <span class="pill pill-lavender" style="padding:8px;"><span class="material-symbols-rounded" style="font-size:18px;">translate</span></span>
            <div>
              <div style="font-weight:700;font-size:0.94rem;">${tr('Idioma', 'Language')}</div>
              <div class="tiny">${currentLang === 'en' ? 'English' : 'Español'}</div>
            </div>
          </div>
          <span class="material-symbols-rounded" style="color:var(--gray);">chevron_right</span>
        </button>

        <div class="divider"></div>

        <button type="button" class="dropdown-item row-between" style="padding:12px 4px;" id="open-blocked-users-btn">
          <div class="row">
            <span class="pill pill-lavender" style="padding:8px;"><span class="material-symbols-rounded" style="font-size:18px;">block</span></span>
            <div>
              <div style="font-weight:700;font-size:0.94rem;">${tr('Usuarios bloqueados', 'Blocked users')}</div>
              <div class="tiny">${state.blockedEntries.length} ${state.blockedEntries.length === 1 ? tr('bloqueado', 'blocked') : tr('bloqueados', 'blocked')}</div>
            </div>
          </div>
          <span class="material-symbols-rounded" style="color:var(--gray);">chevron_right</span>
        </button>

        <div class="divider"></div>

        <button type="button" class="dropdown-item row-between" style="padding:12px 4px;" id="open-about-view-btn">
          <div class="row">
            <span class="pill pill-lavender" style="padding:8px;"><span class="material-symbols-rounded" style="font-size:18px;">info</span></span>
            <div style="font-weight:700;font-size:0.94rem;">${tr('Sobre Wawitapp', 'About Wawitapp')}</div>
          </div>
          <span class="material-symbols-rounded" style="color:var(--gray);">chevron_right</span>
        </button>

        <div class="divider"></div>

        <button type="button" class="dropdown-item danger row-between" style="padding:12px 4px;" id="profile-logout-btn">
          <div class="row">
            <span class="pill" style="background:var(--coral-bg);color:var(--coral-alert);padding:8px;"><span class="material-symbols-rounded" style="font-size:18px;">logout</span></span>
            <span style="font-weight:700;font-size:0.94rem;">${tr('Cerrar Sesión', 'Sign Out')}</span>
          </div>
          <span class="material-symbols-rounded">chevron_right</span>
        </button>
      </div>
    </div>
  `;
}

export function renderAboutView() {
  return `
    <div class="stack-md">
      <button type="button" class="btn btn-soft btn-sm" style="align-self:flex-start;" id="about-back-profile-btn">
        <span class="material-symbols-rounded" style="font-size:17px;">arrow_back</span>
        ${tr('Volver a Mi Perfil', 'Back to My Profile')}
      </button>

      <div class="card stack-sm" style="text-align:center;background:linear-gradient(180deg,var(--soft-lavender) 0%,#FFFFFF 100%);padding:26px;">
        <img src="./assets/wawitapp_isotype.png" alt="Wawitapp" style="width:76px;height:76px;border-radius:20px;margin:0 auto;" />
        <h2 style="margin:6px 0 0;">Wawitapp</h2>
        <div style="color:var(--lavender-dark);font-weight:700;">${tr('Tu comunidad cercana para criar en compañía de 0 a 3 años.', 'Your local community for parenting together aged 0 to 3.')}</div>
        <div class="row-wrap" style="justify-content:center;margin-top:6px;">
          <span class="pill pill-lavender">👶 ${tr('Crianza 0 a 3 años', '0–3 Parenting')}</span>
          <span class="pill pill-green">💜 ${tr('100% Gratuita', '100% Free')}</span>
          <span class="pill pill-lavender">📍 ${tr('En tu ciudad', 'In your city')}</span>
        </div>
      </div>

      <div class="grid-3">
        <div class="card stack-sm">
          <img src="./assets/about_hero_parents_baby.jpg" alt="${tr('Crianza acompañada', 'Supportive parenting')}" style="border-radius:14px;aspect-ratio:16/10;object-fit:cover;" />
          <h3 style="margin:0;">${tr('Crianza acompañada y real', 'Real, supportive parenting')}</h3>
          <p class="muted" style="margin:0;">${tr('Un espacio seguro y solidario para compartir experiencias con madres y padres de tu ciudad.', 'A safe, caring space to connect and share tips with families in your city.')}</p>
        </div>
        <div class="card stack-sm">
          <img src="./assets/about_sharing_donations.jpg" alt="${tr('Donaciones solidarias', 'Solidarity donations')}" style="border-radius:14px;aspect-ratio:16/10;object-fit:cover;" />
          <h3 style="margin:0;">${tr('Todo en un solo lugar', 'Everything in one place')}</h3>
          <p class="muted" style="margin:0;">${tr('Donaciones gratuitas, muro de comunidad, foros temáticos de recetas, sueño, estimulación y salud, más chat privado.', 'Free donations, community wall, forums on feeding, sleep, stimulation, and health, plus private chat.')}</p>
        </div>
        <div class="card stack-sm">
          <img src="./assets/about_community_growth.jpg" alt="${tr('Etapa 0 a 3 años', '0 to 3 stage')}" style="border-radius:14px;aspect-ratio:16/10;object-fit:cover;" />
          <h3 style="margin:0;">${tr('Cuidamos la etapa de tu bebé', "Tailored to your baby's stage")}</h3>
          <p class="muted" style="margin:0;">${tr('Modo Activo (< 36 meses) con acceso total y Modo Histórico (3+ años) para seguir donando y aconsejando.', 'Active Mode (< 36 months) with full access and Historical Mode (3+ years) to keep donating and advising.')}</p>
        </div>
      </div>

      <div class="card card-lavender stack-sm">
        <h3 style="margin:0;">${tr('Nuestros Valores', 'Our Values')}</h3>
        <div class="row"><span class="material-symbols-rounded" style="color:var(--lavender-dark);">handshake</span><span>${tr('Empatía, respeto y cero ventas: todo es gratuito.', 'Empathy, respect, and zero commercial use: everything is free.')}</span></div>
        <div class="row"><span class="material-symbols-rounded" style="color:var(--lavender-dark);">location_on</span><span>${tr('Conexión real con familias de tu misma ciudad.', 'Real local connections with families in your city.')}</span></div>
      </div>

      <div class="row-between card" style="flex-wrap:wrap;gap:12px;">
        <span style="font-weight:700;color:var(--gray);">${tr('Desarrollado por Robirabs', 'Developed by Robirabs')}</span>
        <div class="row-wrap" style="gap:8px;">
          <a href="./privacidad.html" target="_blank" rel="noopener" class="btn btn-outline btn-sm">${tr('Política de Privacidad', 'Privacy Policy')}</a>
          <a href="./condiciones.html" target="_blank" rel="noopener" class="btn btn-outline btn-sm">${tr('Condiciones del Servicio', 'Terms of Service')}</a>
          <a href="${GITHUB_REPO_URL}" target="_blank" rel="noopener" class="btn btn-soft btn-sm">GitHub</a>
          <a href="${APK_LATEST_URL}" target="_blank" rel="noopener" class="btn btn-deep btn-sm">${tr('Descargar APK', 'Download APK')}</a>
        </div>
      </div>
    </div>
  `;
}

let editBabiesDraft = [];

export function renderEditProfileModal() {
  const user = state.currentUser;
  if (!editBabiesDraft.length) editBabiesDraft = getProfileBabies().map((b) => ({ ...b }));
  const maxDate = new Date().toISOString().slice(0, 10);

  return `
    <div class="modal-backdrop">
      <div class="modal-card stack-md">
        <div class="row-between">
          <h3 style="margin:0;">${tr('Editar perfil y bebés', 'Edit profile & babies')}</h3>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>
        <form id="edit-profile-form" class="stack-md">
          <div class="grid-2">
            <div class="field-group">
              <label class="field-label">${tr('Tu nombre', 'Your name')}</label>
              <input class="input" type="text" name="fullName" value="${escapeHtml(user.full_name)}" required />
            </div>
            <div class="field-group">
              <label class="field-label">${tr('Nombre del hogar', 'Household name')}</label>
              <input class="input" type="text" name="familyName" value="${escapeHtml(state.myFamily?.family_name || '')}" />
            </div>
          </div>

          <div class="field-group">
            <label class="field-label">${tr('Ciudad o distrito', 'City or district')}</label>
            <div class="city-autocomplete-wrap">
              <input class="input" type="text" id="ep-city" name="manualLocation" value="${escapeHtml(user.manual_location)}" autocomplete="off" required />
              <div class="city-suggestions" id="ep-city-list" hidden></div>
            </div>
          </div>

          <div class="stack-sm">
            <div class="row-between">
              <span class="field-label">${tr('Bebés', 'Babies')} (${editBabiesDraft.length}/${MAX_FAMILY_BABIES})</span>
              ${
                editBabiesDraft.length < MAX_FAMILY_BABIES
                  ? `<button type="button" class="btn btn-soft btn-sm" id="ep-add-baby-btn">+ ${tr('Agregar bebé', 'Add baby')}</button>`
                  : ''
              }
            </div>
            ${editBabiesDraft
              .map(
                (b, i) => `
              <div class="card" style="background:var(--soft-lavender-elevated);padding:10px;">
                <div class="row-between" style="margin-bottom:6px;">
                  <strong style="font-size:0.83rem;">${tr('Bebé', 'Baby')} ${i + 1}</strong>
                  ${
                    editBabiesDraft.length > 1
                      ? `<button type="button" class="text-link" style="color:var(--coral-alert);font-size:0.78rem;" data-ep-remove-baby="${i}">${tr('Quitar', 'Remove')}</button>`
                      : ''
                  }
                </div>
                <div class="grid-2">
                  <input class="input" type="text" data-ep-name="${i}" value="${escapeHtml(b.name)}" placeholder="${tr('Nombre del bebé', 'Baby name')}" style="background:var(--white);" />
                  <input class="input" type="date" max="${maxDate}" data-ep-date="${i}" value="${escapeHtml(b.birth_date)}" style="background:var(--white);" required />
                </div>
              </div>
            `
              )
              .join('')}
          </div>

          <div class="row-between" style="justify-content:flex-end;">
            <button type="button" class="btn btn-soft" data-close-modal="true">${tr('Cancelar', 'Cancel')}</button>
            <button type="submit" class="btn btn-deep">${tr('Guardar cambios', 'Save changes')}</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function bindProfileEvents(container) {
  container.querySelectorAll('[data-profile-tile]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-profile-tile');
      patchState({ profileActivityTab: state.profileActivityTab === target ? null : target });
    });
  });

  container.querySelector('#profile-open-friends-btn')?.addEventListener('click', () => openModal('friends_sheet'));
  container.querySelector('#open-household-modal-btn')?.addEventListener('click', () => openModal('household_sheet'));
  container.querySelector('#open-language-modal-btn')?.addEventListener('click', () => openModal('language_picker'));
  container.querySelector('#open-blocked-users-btn')?.addEventListener('click', () => openModal('blocked_users'));
  container.querySelector('#open-about-view-btn')?.addEventListener('click', () => patchState({ activeTab: 'about' }));
  container.querySelector('#about-back-profile-btn')?.addEventListener('click', () => patchState({ activeTab: 'profile' }));

  container.querySelector('#open-edit-profile-btn')?.addEventListener('click', () => {
    editBabiesDraft = getProfileBabies().map((b) => ({ ...b }));
    openModal('edit_profile');
  });

  container.querySelector('#profile-logout-btn')?.addEventListener('click', async () => {
    if (!confirm(tr('¿Cerrar sesión en Wawitapp Web?', 'Sign out from Wawitapp Web?'))) return;
    await signOut();
  });

  container.querySelectorAll('[data-jump-forum-thread]').forEach((row) => {
    row.addEventListener('click', (e) => {
      if (e.target.closest('[data-profile-unpin]')) return;
      const thread = state.threads.find((t) => t.id === row.getAttribute('data-jump-forum-thread'));
      if (!thread) return;
      patchState({
        activeTab: 'forums',
        selectedForumCategoryId: thread.category_id,
        forumSearchQuery: '',
        highlightedThreadId: thread.id,
      });
    });
  });

  container.querySelectorAll('[data-profile-unpin]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      await togglePinThread(btn.getAttribute('data-profile-unpin'));
    });
  });

  container.querySelectorAll('[data-prof-del-don]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const don = state.donations.find((d) => d.id === btn.getAttribute('data-prof-del-don'));
      if (!don || !confirm(tr(`¿Eliminar "${don.title}"?`, `Delete "${don.title}"?`))) return;
      try {
        await deleteDonation(don);
        showToast(tr('Donación eliminada del historial.', 'Donation removed from history.'));
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-prof-republish]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-prof-republish');
      try {
        await republishDonation(id, 1);
        showToast(tr('¡Donación vuelta a publicar!', 'Donation republished!'));
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-prof-accept-req]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await acceptDonationRequest(
          btn.getAttribute('data-prof-accept-req'),
          btn.getAttribute('data-requester-id'),
          btn.getAttribute('data-req-id')
        );
        showToast(tr('¡Solicitud aceptada! Ya puedes coordinar en Mensajes.', 'Request accepted! Coordinate in Messages.'));
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

export function bindEditProfileModal(modalRoot) {
  bindCityAutocomplete(
    modalRoot.querySelector('#ep-city'),
    modalRoot.querySelector('#ep-city-list'),
    () => {}
  );

  modalRoot.querySelectorAll('[data-ep-name]').forEach((inp) => {
    inp.addEventListener('input', () => {
      editBabiesDraft[Number(inp.getAttribute('data-ep-name'))].name = inp.value;
    });
  });
  modalRoot.querySelectorAll('[data-ep-date]').forEach((inp) => {
    inp.addEventListener('change', () => {
      editBabiesDraft[Number(inp.getAttribute('data-ep-date'))].birth_date = inp.value;
    });
  });

  modalRoot.querySelector('#ep-add-baby-btn')?.addEventListener('click', () => {
    if (editBabiesDraft.length < MAX_FAMILY_BABIES) {
      editBabiesDraft.push({
        id: `baby-${Date.now()}`,
        name: `${tr('Bebé', 'Baby')} ${editBabiesDraft.length + 1}`,
        birth_date: new Date().toISOString().slice(0, 10),
      });
      patchState({});
    }
  });

  modalRoot.querySelectorAll('[data-ep-remove-baby]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-ep-remove-baby'));
      if (editBabiesDraft.length > 1) {
        editBabiesDraft.splice(idx, 1);
        patchState({});
      }
    });
  });

  modalRoot.querySelector('#edit-profile-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      await updateFamilyAndProfile({
        fullName: f.fullName.value,
        familyName: f.familyName.value,
        manualLocation: f.manualLocation.value,
        babies: editBabiesDraft,
      });
      editBabiesDraft = [];
      closeModal();
      showToast(tr('Perfil familiar actualizado en la nube.', 'Family profile synced to cloud.'));
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

export async function triggerLeaveFamily() {
  if (
    !confirm(
      tr(
        '¿Salir de este hogar? Deberás registrar un bebé o unirte a otro hogar para continuar.',
        'Leave this household? You will need to register a baby or join another household to continue.'
      )
    )
  ) {
    return;
  }
  try {
    closeModal();
    await leaveCurrentFamily();
    showToast(tr('Has salido del hogar anterior.', 'You left the previous household.'));
  } catch (err) {
    showToast(err.message, true);
  }
}
