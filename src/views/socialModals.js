import {
  acceptFamilyInvitation,
  blockUserOrFamily,
  clearAllNotifications,
  createFamilyInvitation,
  loadFamilyPublicProfile,
  loadRoomMessages,
  markAllNotificationsRead,
  markNotificationRead,
  openOrCreateFriendChat,
  respondFriendRequest,
  revokeFamilyInvitation,
  searchFamiliesDirectory,
  sendFriendRequest,
  submitContentReport,
  togglePostLike,
  unblockTarget,
  updatePost,
} from '../api.js';
import {
  getLanguage,
  localizeDonationCategory,
  localizeNotificationBody,
  localizeNotificationTitle,
  REPORT_REASONS,
  reportReasonLabel,
  tr,
} from '../i18n.js';
import { closeModal, openModal, patchState, setAppLanguage, showToast, state } from '../state.js';
import { renderAvatar, renderModerationMenuItems, renderThreeDotMenu } from '../ui.js';
import { escapeHtml, isBlockedTarget, nl2brSafe } from '../utils.js';
import { triggerLeaveFamily } from './profileView.js';

export function renderEditPostModal(post) {
  if (!post) return '';
  return `
    <div class="modal-backdrop">
      <div class="modal-card">
        <div class="row-between" style="margin-bottom:12px;">
          <h3 style="margin:0;">${tr('Editar publicación', 'Edit post')}</h3>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>
        <form id="edit-post-form" class="stack-md">
          <input type="hidden" name="postId" value="${escapeHtml(post.id)}" />
          <div class="field-group">
            <label class="field-label">${tr('Contenido', 'Content')}</label>
            <textarea class="textarea" name="content" required>${escapeHtml(post.content)}</textarea>
          </div>
          <div class="field-group">
            <label class="field-label">${tr('Visibilidad', 'Audience')}</label>
            <select class="select" name="audience">
              <option value="PUBLIC" ${post.audience === 'PUBLIC' ? 'selected' : ''}>${tr('Toda la comunidad', 'All community')}</option>
              <option value="FRIENDS" ${post.audience === 'FRIENDS' ? 'selected' : ''}>${tr('Solo amistades', 'Friends only')}</option>
            </select>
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

export function renderFriendsModal() {
  const nonBlockedFriends = state.friendFamilies.filter(
    (f) => !isBlockedTarget(null, f.family_id, state.blockedUserIds, state.blockedFamilyIds)
  );
  const visibleSearchResults = state.familySearchResults.filter(
    (f) => !isBlockedTarget(null, f.family_id, state.blockedUserIds, state.blockedFamilyIds)
  );

  const accepted = nonBlockedFriends.filter((f) => f.status === 'ACCEPTED');
  const incoming = nonBlockedFriends.filter((f) => f.status === 'PENDING' && f.is_incoming);
  const outgoing = nonBlockedFriends.filter((f) => f.status === 'PENDING' && !f.is_incoming);

  return `
    <div class="modal-backdrop">
      <div class="modal-card wide stack-md">
        <div class="row-between">
          <h3 style="margin:0;">${tr('Amistades y Directorio de Familias', 'Friends & Family Directory')}</h3>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>

        <form id="friends-search-form" class="row">
          <input class="input" type="search" id="friends-search-input" value="${escapeHtml(state.familySearchQuery)}" placeholder="${tr('🔍 Buscar familias por nombre o ciudad...', '🔍 Search families by name or city...')}" />
          <button type="submit" class="btn btn-deep btn-sm">${tr('Buscar', 'Search')}</button>
        </form>

        ${
          incoming.length
            ? `<div class="stack-sm">
                 <strong style="font-size:0.88rem;color:var(--lavender-dark);">${tr('Solicitudes recibidas', 'Incoming requests')} (${incoming.length})</strong>
                 ${incoming
                   .map(
                     (f) => `
                   <div class="card card-lavender row-between" style="padding:10px 12px;flex-wrap:wrap;">
                     <div class="row" style="cursor:pointer;min-width:0;flex:1;" data-open-family-modal="${escapeHtml(f.family_id)}">
                       ${renderAvatar(f.displayName, f.avatar_url)}
                       <div style="min-width:0;">
                         <div style="font-weight:700;font-size:0.9rem;">${escapeHtml(f.displayName)}</div>
                         <div class="tiny">📍 ${escapeHtml(f.manual_location)} · ${escapeHtml(f.baby_stage_label)}</div>
                       </div>
                     </div>
                     <div class="row-wrap" style="gap:6px;">
                       <button type="button" class="btn btn-deep btn-sm" style="min-width:116px;" data-resp-friend="${escapeHtml(f.friendship_id)}" data-accept="true">${tr('Aceptar solicitud', 'Accept request')}</button>
                       <button type="button" class="btn btn-text-danger btn-sm" data-resp-friend="${escapeHtml(f.friendship_id)}" data-accept="false">${tr('Rechazar', 'Decline')}</button>
                     </div>
                   </div>
                 `
                   )
                   .join('')}
               </div>`
            : ''
        }

        <div class="stack-sm">
          <strong style="font-size:0.88rem;">${tr('Tus amistades', 'Your friends')} (${accepted.length})</strong>
          ${
            accepted.length === 0
              ? `<div class="muted">${tr('Todavía no has aceptado amistades. ¡Busca familias arriba para conectar!', 'No friends yet. Search families above to connect!')}</div>`
              : accepted
                  .map(
                    (f) => `
                  <div class="card row-between" style="background:var(--bg);box-shadow:none;padding:10px 12px;flex-wrap:wrap;">
                    <div class="row" style="cursor:pointer;min-width:0;flex:1;" data-open-family-modal="${escapeHtml(f.family_id)}">
                      ${renderAvatar(f.displayName, f.avatar_url)}
                      <div style="min-width:0;">
                        <div style="font-weight:700;font-size:0.9rem;">${escapeHtml(f.displayName)}</div>
                        <div class="tiny">📍 ${escapeHtml(f.manual_location)} · ${escapeHtml(f.baby_stage_label)}</div>
                      </div>
                    </div>
                    <div class="row-wrap" style="gap:6px;">
                      <button type="button" class="btn btn-soft btn-sm" data-friend-chat="${escapeHtml(f.family_id)}">${tr('Enviar mensaje', 'Send message')}</button>
                      <button type="button" class="btn btn-outline btn-sm" data-open-family-modal="${escapeHtml(f.family_id)}">${tr('Ver perfil', 'View profile')}</button>
                    </div>
                  </div>
                `
                  )
                  .join('')
          }
        </div>

        ${
          outgoing.length
            ? `<div class="stack-sm">
                 <strong style="font-size:0.86rem;color:var(--gray);">${tr('Solicitudes enviadas', 'Sent requests')} (${outgoing.length})</strong>
                 ${outgoing
                   .map(
                     (f) => `
                   <div class="card row-between" style="background:var(--bg);box-shadow:none;padding:9px 12px;flex-wrap:wrap;">
                     <div>
                       <div style="font-weight:700;font-size:0.88rem;">${escapeHtml(f.displayName)}</div>
                       <div class="tiny">📍 ${escapeHtml(f.manual_location)}</div>
                     </div>
                     <button type="button" class="btn btn-text-danger btn-sm" data-resp-friend="${escapeHtml(f.friendship_id)}" data-accept="false">${tr('Deshacer solicitud', 'Cancel request')}</button>
                   </div>
                 `
                   )
                   .join('')}
               </div>`
            : ''
        }

        ${
          visibleSearchResults.length
            ? `<div class="stack-sm">
                 <strong style="font-size:0.88rem;">${tr('Resultados del directorio', 'Directory results')} (${visibleSearchResults.length})</strong>
                 ${visibleSearchResults
                   .map(
                     (item) => `
                   <div class="card row-between" style="background:var(--soft-lavender-elevated);padding:10px 12px;flex-wrap:wrap;">
                     <div class="row" style="cursor:pointer;min-width:0;flex:1;" data-open-family-modal="${escapeHtml(item.family_id)}">
                       ${renderAvatar(item.displayName, item.avatar_url)}
                       <div style="min-width:0;">
                         <div style="font-weight:700;font-size:0.9rem;">${escapeHtml(item.displayName)}</div>
                         <div class="tiny">📍 ${escapeHtml(item.manual_location)} · ${escapeHtml(item.baby_stage_label)}</div>
                       </div>
                     </div>
                     <div class="row-wrap" style="gap:6px;">
                       ${
                         item.friendship_status === 'ACCEPTED'
                           ? `<button type="button" class="btn btn-soft btn-sm" data-open-family-modal="${escapeHtml(item.family_id)}">${tr('Amistad ✓', 'Friends ✓')}</button>`
                           : item.friendship_status === 'PENDING'
                             ? item.friendship_id
                               ? `<button type="button" class="btn btn-text-danger btn-sm" data-resp-friend="${escapeHtml(item.friendship_id)}" data-accept="false">${tr('Deshacer', 'Cancel')}</button>`
                               : `<span class="pill pill-lavender">${tr('Pendiente', 'Pending')}</span>`
                             : `<button type="button" class="btn btn-deep btn-sm" data-send-friend-req="${escapeHtml(item.family_id)}">${tr('Agregar', 'Add')}</button>`
                       }
                     </div>
                   </div>
                 `
                   )
                   .join('')}
               </div>`
            : ''
        }
      </div>
    </div>
  `;
}

export function renderFamilyProfileModal() {
  const detail = state.selectedFamilyProfile;
  if (!detail) return '';
  const user = state.currentUser;
  const isMe = user.family_id === detail.family_id;
  const isBlocked = isBlockedTarget(null, detail.family_id, state.blockedUserIds, state.blockedFamilyIds);

  if (isBlocked) {
    return `
      <div class="modal-backdrop">
        <div class="modal-card stack-md" style="text-align:center;">
          <div class="row-between">
            <h3 style="margin:0;">${tr('Perfil Familiar', 'Family Profile')}</h3>
            <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
          </div>
          <div class="card card-amber stack-sm" style="padding:20px;">
            <span class="material-symbols-rounded" style="font-size:34px;color:var(--coral-alert);margin:0 auto;">block</span>
            <strong>${tr('Bloqueaste a esta familia', 'You blocked this family')}</strong>
            <span class="tiny">${tr('Sus publicaciones, donaciones y mensajes están ocultos para ti.', 'Their posts, donations, and messages are hidden from you.')}</span>
            <button type="button" class="btn btn-deep btn-sm" style="align-self:center;margin-top:6px;" data-unblock-entry="true" data-unblock-user="" data-unblock-family="${escapeHtml(detail.family_id)}">${tr('Desbloquear', 'Unblock')}</button>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="modal-backdrop">
      <div class="modal-card wide stack-md">
        <div class="row-between">
          <h3 style="margin:0;">${tr('Perfil Familiar', 'Family Profile')}</h3>
          <div class="row" style="gap:4px;">
            ${
              !isMe
                ? renderThreeDotMenu(
                    `fp-header-${detail.family_id}`,
                    renderModerationMenuItems({
                      reportType: 'FAMILY_PROFILE',
                      targetId: detail.family_id,
                      reportedUserId: '',
                      reportedFamilyId: detail.family_id,
                      preview: `${detail.displayName} · ${detail.manual_location || ''}`,
                      displayName: detail.displayName,
                    })
                  )
                : ''
            }
            <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
          </div>
        </div>

        <div class="card card-lavender row-between" style="flex-wrap:wrap;">
          <div class="row" style="gap:12px;">
            ${renderAvatar(detail.displayName, detail.avatar_url, 'avatar-lg')}
            <div>
              <h2 style="margin:0;font-size:1.15rem;">${escapeHtml(detail.displayName)}</h2>
              <div class="tiny" style="color:var(--charcoal);margin-top:2px;">📍 ${escapeHtml(detail.manual_location)} · ${escapeHtml(detail.baby_stage_label)}</div>
              <div class="tiny">${detail.member_count} ${detail.member_count === 1 ? tr('integrante', 'member') : tr('integrantes', 'members')}</div>
            </div>
          </div>

          ${
            !isMe
              ? `<div class="row-wrap" style="gap:8px;">
                   ${
                     detail.friendship_status === 'ACCEPTED'
                       ? `<div class="menu-wrap">
                            <button type="button" class="btn btn-soft btn-sm" data-menu-toggle="fp-friend-menu">
                              <span>${tr('Amistad ✓', 'Friends ✓')}</span>
                              <span class="material-symbols-rounded" style="font-size:16px;">keyboard_arrow_down</span>
                            </button>
                            <div class="dropdown-menu" data-menu-panel="fp-friend-menu" hidden>
                              <button type="button" class="dropdown-item danger" data-fp-remove-friend="${escapeHtml(detail.friendship_id || '')}">
                                <span class="material-symbols-rounded" style="font-size:17px;">person_remove</span>
                                ${tr('Eliminar amistad', 'Remove friend')}
                              </button>
                            </div>
                          </div>
                          <button type="button" class="btn btn-deep btn-sm" style="min-width:122px;" data-friend-chat="${escapeHtml(detail.family_id)}">${tr('Enviar mensaje', 'Send message')}</button>`
                       : detail.friendship_status === 'PENDING' && detail.is_incoming_request
                         ? `<button type="button" class="btn btn-deep btn-sm" style="min-width:128px;" data-resp-friend="${escapeHtml(detail.friendship_id)}" data-accept="true">${tr('Aceptar solicitud', 'Accept request')}</button>`
                         : detail.friendship_status === 'PENDING' && detail.friendship_id
                           ? `<button type="button" class="btn btn-text-danger btn-sm" data-resp-friend="${escapeHtml(detail.friendship_id)}" data-accept="false">${tr('Deshacer solicitud', 'Cancel request')}</button>`
                           : `<button type="button" class="btn btn-deep btn-sm" style="min-width:142px;" data-send-friend-req="${escapeHtml(detail.family_id)}">${tr('Enviar solicitud de amistad', 'Send friend request')}</button>`
                   }
                 </div>`
              : ''
          }
        </div>

        ${
          detail.pinnedRecipes?.length
            ? `<div class="stack-sm">
                 <strong style="font-size:0.9rem;">📌 ${tr('Recetas fijadas compartidas', 'Shared pinned recipes')}</strong>
                 ${detail.pinnedRecipes
                   .map(
                     (r) => `
                   <div class="card" style="background:var(--bg);box-shadow:none;padding:10px 12px;">
                     <div style="font-weight:700;font-size:0.88rem;">${escapeHtml(r.title)}</div>
                     <div class="tiny" style="margin-top:2px;">${tr('Por', 'By')} ${escapeHtml(r.author_name)} · 👍 ${r.upvotes_count}</div>
                   </div>
                 `
                   )
                   .join('')}
               </div>`
            : ''
        }

        <div class="stack-sm">
          <strong style="font-size:0.9rem;">🎁 ${tr('Donaciones activas', 'Active donations')} (${detail.donations?.length || 0})</strong>
          ${
            !detail.donations?.length
              ? `<div class="muted">${tr('No tiene donaciones activas en este momento.', 'No active donations right now.')}</div>`
              : detail.donations
                  .map(
                    (d) => `
                  <div class="card row-between" style="background:var(--bg);box-shadow:none;padding:10px 12px;">
                    <div>
                      <div style="font-weight:700;font-size:0.9rem;">${escapeHtml(d.title)}</div>
                      <div class="tiny">${escapeHtml(localizeDonationCategory(d.category))} · ${d.quantity} ${tr('disp.', 'avail.')}</div>
                    </div>
                    <span class="pill pill-green">${tr('Disponible', 'Available')}</span>
                  </div>
                `
                  )
                  .join('')
          }
        </div>

        <div class="stack-sm">
          <strong style="font-size:0.9rem;">💬 ${tr('Publicaciones recientes', 'Recent posts')} (${detail.communityPosts?.length || 0})</strong>
          ${
            !detail.communityPosts?.length
              ? `<div class="muted">${tr('Sin publicaciones visibles.', 'No visible posts.')}</div>`
              : detail.communityPosts
                  .slice(0, 6)
                  .map(
                    (p) => `
                  <div class="card stack-sm" style="background:var(--bg);box-shadow:none;padding:12px;">
                    <div class="row-between">
                      <div class="tiny"><strong>${escapeHtml(p.displayAuthorName)}</strong> · ${escapeHtml(p.relativeTime)}</div>
                      ${
                        !isMe
                          ? renderThreeDotMenu(
                              `fp-post-${p.id}`,
                              renderModerationMenuItems({
                                reportType: 'COMMUNITY_POST',
                                targetId: p.id,
                                reportedUserId: p.author_id || '',
                                reportedFamilyId: p.family_id || detail.family_id,
                                preview: p.content || '',
                                displayName: p.displayAuthorName,
                              })
                            )
                          : ''
                      }
                    </div>
                    <div style="font-size:0.9rem;">${nl2brSafe(p.content)}</div>
                    <div class="row" style="gap:14px;">
                      <button type="button" class="btn btn-sm" style="background:transparent;padding:2px 4px;color:${p.isLikedByMe ? 'var(--coral-heart)' : 'var(--gray)'};" data-fp-like-post="${escapeHtml(p.id)}">
                        <span class="material-symbols-rounded ${p.isLikedByMe ? 'filled' : ''}" style="font-size:17px;">favorite</span>
                        <span>${p.likes_count || 0}</span>
                      </button>
                      <span class="tiny">${p.comments?.length || 0} ${tr('comentarios', 'comments')}</span>
                    </div>
                  </div>
                `
                  )
                  .join('')
          }
        </div>
      </div>
    </div>
  `;
}

export function renderHouseholdModal() {
  const familyName = state.myFamily?.family_name || tr('Mi hogar', 'My household');
  return `
    <div class="modal-backdrop">
      <div class="modal-card stack-md">
        <div class="row-between">
          <h3 style="margin:0;">${tr('Hogar y Cuenta Compartida', 'Household & Shared Account')}</h3>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>

        <div class="card card-lavender stack-sm">
          <div style="font-weight:800;">${escapeHtml(familyName)}</div>
          <div class="tiny" style="color:var(--charcoal);">${tr('Miembros:', 'Members:')} ${state.householdMembers.map((m) => escapeHtml(m.full_name)).join(', ') || escapeHtml(state.currentUser.full_name)}</div>
        </div>

        <form id="create-invite-form" class="stack-sm">
          <label class="field-label">${tr('Invitar a tu pareja (correo opcional)', 'Invite your partner (optional email)')}</label>
          <div class="row">
            <input class="input" type="email" name="invitedEmail" placeholder="${tr('pareja@correo.com (opcional)', 'partner@email.com (optional)')}" />
            <button type="submit" class="btn btn-deep btn-sm">${tr('Generar código', 'Generate code')}</button>
          </div>
        </form>

        ${
          state.sentInvitations.length
            ? `<div class="stack-sm">
                 <strong style="font-size:0.86rem;">${tr('Códigos activos', 'Active codes')}</strong>
                 ${state.sentInvitations
                   .map(
                     (inv) => `
                   <div class="card row-between" style="background:var(--bg);box-shadow:none;padding:10px 12px;">
                     <div>
                       <div style="font-weight:800;letter-spacing:0.06em;color:var(--lavender-dark);">${escapeHtml(inv.invite_code)}</div>
                       <div class="tiny">${inv.invited_email ? `${tr('Para', 'For')} ${escapeHtml(inv.invited_email)}` : tr('Código abierto de invitación', 'Open invite code')}</div>
                     </div>
                     <div class="row" style="gap:4px;">
                       <button type="button" class="btn btn-soft btn-sm" data-copy-code="${escapeHtml(inv.invite_code)}">${tr('Copiar', 'Copy')}</button>
                       <button type="button" class="icon-btn" style="color:var(--coral-alert);" data-revoke-invite="${escapeHtml(inv.id)}" title="${tr('Revocar', 'Revoke')}">
                         <span class="material-symbols-rounded" style="font-size:18px;">delete_outline</span>
                       </button>
                     </div>
                   </div>
                 `
                   )
                   .join('')}
               </div>`
            : ''
        }

        <div class="divider"></div>

        <form id="join-invite-form" class="stack-sm">
          <label class="field-label">${tr('¿Ya tienes un código de tu pareja?', "Already have your partner's code?")}</label>
          <div class="row">
            <input class="input" type="text" name="inviteCode" placeholder="${tr('Ej. WAWI-7K3P', 'e.g. WAWI-7K3P')}" required />
            <button type="submit" class="btn btn-soft btn-sm">${tr('Unirme', 'Join')}</button>
          </div>
        </form>

        <div class="divider"></div>

        <button type="button" class="btn btn-danger-outline" id="leave-family-btn">
          ${tr('Salir de este hogar', 'Leave this household')}
        </button>
      </div>
    </div>
  `;
}

export function renderNotificationsModal() {
  const list = state.notifications;
  return `
    <div class="modal-backdrop">
      <div class="modal-card stack-md">
        <div class="row-between">
          <h3 style="margin:0;">${tr('Notificaciones', 'Notifications')}</h3>
          <div class="row" style="gap:6px;">
            ${list.some((n) => !n.is_read) ? `<button type="button" class="text-link" id="notif-mark-all-btn">${tr('Marcar leídas', 'Mark all read')}</button>` : ''}
            ${list.length ? `<button type="button" class="text-link" style="color:var(--coral-alert);" id="notif-clear-all-btn">${tr('Limpiar', 'Clear')}</button>` : ''}
            <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
          </div>
        </div>

        ${
          list.length === 0
            ? `<div style="text-align:center;padding:28px;">
                 <div style="font-size:2rem;margin-bottom:6px;">🔔</div>
                 <div style="font-weight:700;">${tr('Estás al día', "You're all caught up")}</div>
                 <div class="muted" style="margin-top:4px;">${tr('Aquí verás comentarios en comunidad, mensajes, solicitudes de donación y amistades.', 'Community comments, messages, donation requests, and friends appear here.')}</div>
               </div>`
            : `<div class="stack-sm">
                 ${list
                   .map(
                     (n) => `
                   <div class="card row-between" style="cursor:pointer;background:${n.is_read ? '#FFFFFF' : 'var(--soft-lavender-elevated)'};border:1px solid ${n.is_read ? 'var(--border-subtle)' : 'var(--lavender)'};padding:12px;" data-click-notif="${escapeHtml(n.id)}">
                     <div>
                       <div class="row" style="gap:6px;">
                         <strong style="font-size:0.9rem;">${escapeHtml(localizeNotificationTitle(n))}</strong>
                         ${!n.is_read ? `<span style="width:8px;height:8px;border-radius:50%;background:var(--coral-alert);display:inline-block;"></span>` : ''}
                       </div>
                       <div class="muted" style="font-size:0.84rem;margin-top:2px;">${escapeHtml(localizeNotificationBody(n))}</div>
                       <div class="tiny" style="margin-top:3px;">${escapeHtml(n.relativeTime)}</div>
                     </div>
                   </div>
                 `
                   )
                   .join('')}
               </div>`
        }
      </div>
    </div>
  `;
}

export function renderReportContentModal(data) {
  if (!data) return '';
  return `
    <div class="modal-backdrop">
      <div class="modal-card stack-md">
        <div class="row-between">
          <div class="row" style="gap:8px;">
            <span class="pill" style="background:var(--coral-bg);color:var(--coral-alert);padding:7px;">
              <span class="material-symbols-rounded" style="font-size:18px;">flag</span>
            </span>
            <h3 style="margin:0;">${tr('Denunciar contenido o usuario', 'Report content or user')}</h3>
          </div>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>

        ${
          data.preview
            ? `<div class="card" style="background:var(--bg);box-shadow:none;padding:10px 12px;">
                 <div class="tiny" style="font-weight:700;">${tr('Referencia:', 'Target:')}</div>
                 <div class="muted" style="margin-top:2px;font-size:0.83rem;">${escapeHtml(data.preview)}</div>
               </div>`
            : ''
        }

        <form id="report-content-form" class="stack-md">
          <div class="field-group">
            <label class="field-label">${tr('Motivo *', 'Reason *')}</label>
            <div class="stack-sm">
              ${REPORT_REASONS.map(
                (r, idx) => `
                <label class="row" style="cursor:pointer;padding:8px 10px;border-radius:12px;background:var(--soft-lavender-elevated);gap:8px;">
                  <input type="radio" name="reason" value="${escapeHtml(r.id)}" ${idx === 0 ? 'checked' : ''} style="accent-color:var(--lavender-dark);" />
                  <span style="font-size:0.86rem;font-weight:600;">${escapeHtml(reportReasonLabel(r.id))}</span>
                </label>
              `
              ).join('')}
            </div>
          </div>

          <div class="field-group">
            <label class="field-label">${tr('Detalles adicionales (opcional)', 'Additional details (optional)')}</label>
            <textarea class="textarea" name="details" maxlength="600" placeholder="${tr('Cuéntanos qué ocurrió para poder revisarlo...', 'Tell us what happened so we can review it...')}"></textarea>
          </div>

          <div class="row-between" style="justify-content:flex-end;">
            <button type="button" class="btn btn-soft" data-close-modal="true">${tr('Cancelar', 'Cancel')}</button>
            <button type="submit" class="btn btn-deep" id="submit-report-btn">${tr('Enviar denuncia', 'Submit report')}</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function renderBlockConfirmModal(data) {
  if (!data) return '';
  const name = data.displayName || tr('Usuario', 'User');
  return `
    <div class="modal-backdrop">
      <div class="modal-card stack-md">
        <div class="row-between">
          <div class="row" style="gap:8px;">
            <span class="pill" style="background:var(--coral-bg);color:var(--coral-alert);padding:7px;">
              <span class="material-symbols-rounded" style="font-size:18px;">block</span>
            </span>
            <h3 style="margin:0;">${tr('Bloquear usuario', 'Block user')}</h3>
          </div>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>

        <p style="margin:0;line-height:1.55;font-size:0.93rem;">
          ${tr(
            `¿Deseas bloquear a <strong>${escapeHtml(name)}</strong>? Dejarás de ver sus publicaciones, comentarios, donaciones y conversaciones en toda la aplicación. Podrás desbloquearlo desde Perfil.`,
            `Block <strong>${escapeHtml(name)}</strong>? You will no longer see their posts, comments, donations, or conversations across the app. You can unblock them anytime from Profile.`
          )}
        </p>

        <div class="row-between" style="justify-content:flex-end;">
          <button type="button" class="btn btn-soft" data-close-modal="true">${tr('Cancelar', 'Cancel')}</button>
          <button type="button" class="btn btn-danger-outline" id="confirm-block-btn">${tr('Bloquear', 'Block')}</button>
        </div>
      </div>
    </div>
  `;
}

export function renderBlockedUsersModal() {
  const list = state.blockedEntries;
  return `
    <div class="modal-backdrop">
      <div class="modal-card stack-md">
        <div class="row-between">
          <h3 style="margin:0;">${tr('Usuarios bloqueados', 'Blocked users')}</h3>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>

        ${
          list.length === 0
            ? `<div style="text-align:center;padding:24px;">
                 <div style="font-size:1.8rem;margin-bottom:6px;">🛡️</div>
                 <div style="font-weight:700;">${tr('No tienes usuarios bloqueados', 'No blocked users')}</div>
                 <div class="muted" style="margin-top:4px;">${tr('Cuando bloquees a un usuario o familia, aparecerá aquí para poder gestionarlo.', 'Any blocked users or families will appear here so you can manage them.')}</div>
               </div>`
            : `<div class="stack-sm">
                 ${list
                   .map(
                     (entry) => `
                   <div class="card row-between" style="background:var(--bg);box-shadow:none;padding:10px 12px;">
                     <div>
                       <div style="font-weight:700;font-size:0.9rem;">${escapeHtml(entry.displayName)}</div>
                       <div class="tiny">${tr('Contenido oculto', 'Content hidden')}</div>
                     </div>
                     <button type="button" class="btn btn-soft btn-sm"
                       data-unblock-entry="true"
                       data-unblock-user="${escapeHtml(entry.blocked_user_id || '')}"
                       data-unblock-family="${escapeHtml(entry.blocked_family_id || '')}">
                       ${tr('Desbloquear', 'Unblock')}
                     </button>
                   </div>
                 `
                   )
                   .join('')}
               </div>`
        }
      </div>
    </div>
  `;
}

export function renderLanguagePickerModal() {
  const current = getLanguage();
  return `
    <div class="modal-backdrop">
      <div class="modal-card stack-md" style="max-width:400px;">
        <div class="row-between">
          <h3 style="margin:0;">${tr('Idioma de la aplicación', 'App Language')}</h3>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>
        <div class="stack-sm">
          <button type="button" class="dashboard-tile ${current === 'es' ? 'selected' : ''}" data-choose-lang="es">
            <div>
              <div style="font-weight:800;">Español</div>
              <div class="tiny">Spanish</div>
            </div>
            ${current === 'es' ? '<span class="material-symbols-rounded" style="color:var(--lavender-dark);">check_circle</span>' : ''}
          </button>
          <button type="button" class="dashboard-tile ${current === 'en' ? 'selected' : ''}" data-choose-lang="en">
            <div>
              <div style="font-weight:800;">English</div>
              <div class="tiny">Inglés</div>
            </div>
            ${current === 'en' ? '<span class="material-symbols-rounded" style="color:var(--lavender-dark);">check_circle</span>' : ''}
          </button>
        </div>
      </div>
    </div>
  `;
}

export function bindModerationTriggers(root) {
  if (!root) return;
  root.querySelectorAll('[data-report-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openModal('report_content', {
        targetType: btn.getAttribute('data-report-type'),
        targetId: btn.getAttribute('data-report-id'),
        reportedUserId: btn.getAttribute('data-report-user-id') || null,
        reportedFamilyId: btn.getAttribute('data-report-family-id') || null,
        preview: btn.getAttribute('data-report-preview') || '',
      });
    });
  });

  root.querySelectorAll('[data-block-user-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openModal('block_confirm', {
        targetUserId: btn.getAttribute('data-block-user-id') || null,
        targetFamilyId: btn.getAttribute('data-block-family-id') || null,
        displayName: btn.getAttribute('data-block-name') || tr('Usuario', 'User'),
      });
    });
  });
}

export function bindSocialModals(modalRoot) {
  modalRoot.querySelector('#edit-post-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      await updatePost(f.postId.value, f.content.value, f.audience.value);
      closeModal();
      showToast(tr('Publicación actualizada.', 'Post updated.'));
    } catch (err) {
      showToast(err.message, true);
    }
  });

  modalRoot.querySelector('#friends-search-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = modalRoot.querySelector('#friends-search-input').value;
    patchState({ familySearchQuery: q });
    await searchFamiliesDirectory(q);
  });

  modalRoot.querySelectorAll('[data-open-family-modal]').forEach((el) => {
    el.addEventListener('click', async () => {
      try {
        await loadFamilyPublicProfile(el.getAttribute('data-open-family-modal'));
        openModal('family_profile');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  modalRoot.querySelectorAll('[data-send-friend-req]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await sendFriendRequest(btn.getAttribute('data-send-friend-req'));
        showToast(tr('Solicitud de amistad enviada.', 'Friend request sent.'));
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  modalRoot.querySelectorAll('[data-resp-friend]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const accept = btn.getAttribute('data-accept') === 'true';
        await respondFriendRequest(btn.getAttribute('data-resp-friend'), accept);
        showToast(accept ? tr('Amistad aceptada.', 'Friend request accepted.') : tr('Solicitud retirada.', 'Request declined.'));
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  modalRoot.querySelectorAll('[data-fp-remove-friend]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const fid = btn.getAttribute('data-fp-remove-friend');
      if (!fid || !confirm(tr('¿Seguro que deseas eliminar esta amistad?', 'Remove this friendship?'))) return;
      try {
        await respondFriendRequest(fid, false);
        showToast(tr('Amistad eliminada.', 'Friendship removed.'));
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  modalRoot.querySelectorAll('[data-friend-chat]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await openOrCreateFriendChat(btn.getAttribute('data-friend-chat'));
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  modalRoot.querySelectorAll('[data-fp-like-post]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await togglePostLike(btn.getAttribute('data-fp-like-post'));
      if (state.selectedFamilyProfile?.family_id) {
        await loadFamilyPublicProfile(state.selectedFamilyProfile.family_id);
      }
    });
  });

  modalRoot.querySelector('#create-invite-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await createFamilyInvitation(e.target.invitedEmail.value);
      e.target.reset();
      showToast(tr('Código de invitación generado.', 'Invite code created.'));
    } catch (err) {
      showToast(err.message, true);
    }
  });

  modalRoot.querySelectorAll('[data-copy-code]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await navigator.clipboard.writeText(btn.getAttribute('data-copy-code'));
      showToast(tr('Código copiado al portapapeles.', 'Code copied to clipboard.'));
    });
  });

  modalRoot.querySelectorAll('[data-revoke-invite]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await revokeFamilyInvitation(btn.getAttribute('data-revoke-invite'));
      showToast(tr('Invitación revocada.', 'Invitation revoked.'));
    });
  });

  modalRoot.querySelector('#join-invite-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await acceptFamilyInvitation(e.target.inviteCode.value);
      closeModal();
      showToast(tr('Te uniste al hogar compartido.', 'You joined the shared household.'));
    } catch (err) {
      showToast(err.message, true);
    }
  });

  modalRoot.querySelector('#leave-family-btn')?.addEventListener('click', triggerLeaveFamily);

  modalRoot.querySelector('#notif-mark-all-btn')?.addEventListener('click', markAllNotificationsRead);
  modalRoot.querySelector('#notif-clear-all-btn')?.addEventListener('click', clearAllNotifications);

  modalRoot.querySelectorAll('[data-click-notif]').forEach((card) => {
    card.addEventListener('click', async () => {
      const n = state.notifications.find((x) => x.id === card.getAttribute('data-click-notif'));
      if (!n) return;
      await markNotificationRead(n.id);
      closeModal();
      if (n.type === 'COMMUNITY_COMMENT' || n.community_post_id) {
        const postId = n.community_post_id || null;
        patchState({
          activeTab: 'community',
          communityFilter: 'ALL',
          focusedCommunityPostId: postId,
          ...(postId
            ? {
                communityExpandedComments: {
                  ...state.communityExpandedComments,
                  [postId]: true,
                },
              }
            : {}),
        });
      } else if (n.room_id) {
        patchState({ activeTab: 'chat', activeRoomId: n.room_id });
        loadRoomMessages(n.room_id).catch(() => {});
      } else if (n.actor_family_id) {
        await loadFamilyPublicProfile(n.actor_family_id);
        openModal('family_profile');
      } else if (n.type === 'DONATION_ACCEPTED') {
        patchState({ activeTab: 'donations' });
      } else {
        openModal('friends_sheet');
      }
    });
  });

  modalRoot.querySelector('#report-content-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = state.modal?.data;
    if (!data) return;
    const f = e.target;
    const submitBtn = modalRoot.querySelector('#submit-report-btn');
    submitBtn.disabled = true;
    try {
      await submitContentReport({
        targetType: data.targetType,
        targetId: data.targetId,
        reportedUserId: data.reportedUserId,
        reportedFamilyId: data.reportedFamilyId,
        targetPreview: data.preview,
        reason: f.reason.value,
        details: f.details.value,
      });
      closeModal();
      showToast(tr('Denuncia enviada. Gracias por cuidar Wawitapp.', 'Report submitted. Thank you for keeping Wawitapp safe.'));
    } catch (err) {
      showToast(err.message, true);
    } finally {
      submitBtn.disabled = false;
    }
  });

  modalRoot.querySelector('#confirm-block-btn')?.addEventListener('click', async () => {
    const data = state.modal?.data;
    if (!data) return;
    try {
      await blockUserOrFamily(data);
      closeModal();
      showToast(tr('Usuario bloqueado. Su contenido ya no aparecerá.', 'User blocked. Their content is now hidden.'));
    } catch (err) {
      showToast(err.message, true);
    }
  });

  modalRoot.querySelectorAll('[data-unblock-entry]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const blockedFamilyId = btn.getAttribute('data-unblock-family') || null;
      try {
        await unblockTarget({
          blockedUserId: btn.getAttribute('data-unblock-user') || null,
          blockedFamilyId,
        });
        if (state.modal?.type === 'family_profile' && blockedFamilyId) {
          await loadFamilyPublicProfile(blockedFamilyId);
        }
        showToast(tr('Usuario desbloqueado.', 'User unblocked.'));
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  modalRoot.querySelectorAll('[data-choose-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lang = btn.getAttribute('data-choose-lang');
      setAppLanguage(lang);
      closeModal();
      showToast(lang === 'en' ? 'Language changed to English.' : 'Idioma cambiado a Español.');
    });
  });
}
