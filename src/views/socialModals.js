import {
  acceptFamilyInvitation,
  addComment,
  clearAllNotifications,
  createFamilyInvitation,
  deleteComment,
  loadFamilyPublicProfile,
  markAllNotificationsRead,
  markNotificationRead,
  openOrCreateFriendChat,
  respondFriendRequest,
  revokeFamilyInvitation,
  searchFamiliesDirectory,
  sendFriendRequest,
  toggleCommentLike,
  togglePostLike,
  updatePost,
} from '../api.js';
import { closeModal, openModal, patchState, showToast, state } from '../state.js';
import { renderAvatar, renderCommentSection, renderThreeDotMenu } from '../ui.js';
import { escapeHtml, nl2brSafe } from '../utils.js';
import { triggerLeaveFamily } from './profileView.js';

export function renderEditPostModal(post) {
  if (!post) return '';
  return `
    <div class="modal-backdrop">
      <div class="modal-card">
        <div class="row-between" style="margin-bottom:12px;">
          <h3 style="margin:0;">Editar publicación</h3>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>
        <form id="edit-post-form" class="stack-md">
          <input type="hidden" name="postId" value="${escapeHtml(post.id)}" />
          <div class="field-group">
            <label class="field-label">Contenido</label>
            <textarea class="textarea" name="content" required>${escapeHtml(post.content)}</textarea>
          </div>
          <div class="field-group">
            <label class="field-label">Visibilidad</label>
            <select class="select" name="audience">
              <option value="PUBLIC" ${post.audience === 'PUBLIC' ? 'selected' : ''}>Toda la comunidad</option>
              <option value="FRIENDS" ${post.audience === 'FRIENDS' ? 'selected' : ''}>Solo amistades</option>
            </select>
          </div>
          <div class="row-between" style="justify-content:flex-end;">
            <button type="button" class="btn btn-soft" data-close-modal="true">Cancelar</button>
            <button type="submit" class="btn btn-deep">Guardar cambios</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function renderFriendsModal() {
  const accepted = state.friendFamilies.filter((f) => f.status === 'ACCEPTED');
  const incoming = state.friendFamilies.filter((f) => f.status === 'PENDING' && f.is_incoming);
  const outgoing = state.friendFamilies.filter((f) => f.status === 'PENDING' && !f.is_incoming);

  return `
    <div class="modal-backdrop">
      <div class="modal-card wide stack-md">
        <div class="row-between">
          <h3 style="margin:0;">Amistades y Directorio de Familias</h3>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>

        <form id="friends-search-form" class="row">
          <input class="input" type="search" id="friends-search-input" value="${escapeHtml(state.familySearchQuery)}" placeholder="🔍 Buscar familias por nombre o ciudad..." />
          <button type="submit" class="btn btn-deep btn-sm">Buscar</button>
        </form>

        ${
          incoming.length
            ? `<div class="stack-sm">
                 <strong style="font-size:0.88rem;color:var(--lavender-dark);">Solicitudes recibidas (${incoming.length})</strong>
                 ${incoming
                   .map(
                     (f) => `
                   <div class="card card-lavender row-between" style="padding:10px 12px;">
                     <div class="row" style="cursor:pointer;" data-open-family-modal="${escapeHtml(f.family_id)}">
                       ${renderAvatar(f.displayName, f.avatar_url)}
                       <div>
                         <div style="font-weight:700;font-size:0.9rem;">${escapeHtml(f.displayName)}</div>
                         <div class="tiny">📍 ${escapeHtml(f.manual_location)} · ${escapeHtml(f.baby_stage_label)}</div>
                       </div>
                     </div>
                     <div class="row" style="gap:6px;">
                       <button type="button" class="btn btn-deep btn-sm" data-resp-friend="${escapeHtml(f.friendship_id)}" data-accept="true">Aceptar</button>
                       <button type="button" class="btn btn-text-danger btn-sm" data-resp-friend="${escapeHtml(f.friendship_id)}" data-accept="false">Rechazar</button>
                     </div>
                   </div>
                 `
                   )
                   .join('')}
               </div>`
            : ''
        }

        <div class="stack-sm">
          <strong style="font-size:0.88rem;">Tus amistades (${accepted.length})</strong>
          ${
            accepted.length === 0
              ? `<div class="muted">Todavía no has aceptado amistades. ¡Busca familias arriba para conectar!</div>`
              : accepted
                  .map(
                    (f) => `
                  <div class="card row-between" style="background:var(--bg);box-shadow:none;padding:10px 12px;">
                    <div class="row" style="cursor:pointer;" data-open-family-modal="${escapeHtml(f.family_id)}">
                      ${renderAvatar(f.displayName, f.avatar_url)}
                      <div>
                        <div style="font-weight:700;font-size:0.9rem;">${escapeHtml(f.displayName)}</div>
                        <div class="tiny">📍 ${escapeHtml(f.manual_location)} · ${escapeHtml(f.baby_stage_label)}</div>
                      </div>
                    </div>
                    <div class="row" style="gap:6px;">
                      <button type="button" class="btn btn-soft btn-sm" data-friend-chat="${escapeHtml(f.family_id)}">Chat</button>
                      <button type="button" class="btn btn-outline btn-sm" data-open-family-modal="${escapeHtml(f.family_id)}">Ver perfil</button>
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
                 <strong style="font-size:0.86rem;color:var(--gray);">Solicitudes enviadas (${outgoing.length})</strong>
                 ${outgoing
                   .map(
                     (f) => `
                   <div class="card row-between" style="background:var(--bg);box-shadow:none;padding:9px 12px;">
                     <div>
                       <div style="font-weight:700;font-size:0.88rem;">${escapeHtml(f.displayName)}</div>
                       <div class="tiny">📍 ${escapeHtml(f.manual_location)}</div>
                     </div>
                     <button type="button" class="btn btn-text-danger btn-sm" data-resp-friend="${escapeHtml(f.friendship_id)}" data-accept="false">Deshacer solicitud</button>
                   </div>
                 `
                   )
                   .join('')}
               </div>`
            : ''
        }

        ${
          state.familySearchResults.length
            ? `<div class="stack-sm">
                 <strong style="font-size:0.88rem;">Resultados del directorio (${state.familySearchResults.length})</strong>
                 ${state.familySearchResults
                   .map(
                     (item) => `
                   <div class="card row-between" style="background:var(--soft-lavender-elevated);padding:10px 12px;">
                     <div class="row" style="cursor:pointer;" data-open-family-modal="${escapeHtml(item.family_id)}">
                       ${renderAvatar(item.displayName, item.avatar_url)}
                       <div>
                         <div style="font-weight:700;font-size:0.9rem;">${escapeHtml(item.displayName)}</div>
                         <div class="tiny">📍 ${escapeHtml(item.manual_location)} · ${escapeHtml(item.baby_stage_label)}</div>
                       </div>
                     </div>
                     <div>
                       ${
                         item.friendship_status === 'ACCEPTED'
                           ? `<button type="button" class="btn btn-soft btn-sm" data-open-family-modal="${escapeHtml(item.family_id)}">Amistad ✓</button>`
                           : item.friendship_status === 'PENDING'
                             ? item.friendship_id
                               ? `<button type="button" class="btn btn-text-danger btn-sm" data-resp-friend="${escapeHtml(item.friendship_id)}" data-accept="false">Deshacer</button>`
                               : `<span class="pill pill-lavender">Pendiente</span>`
                             : `<button type="button" class="btn btn-deep btn-sm" data-send-friend-req="${escapeHtml(item.family_id)}">Agregar</button>`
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

  return `
    <div class="modal-backdrop">
      <div class="modal-card wide stack-md">
        <div class="row-between">
          <h3 style="margin:0;">Perfil Familiar</h3>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>

        <div class="card card-lavender row-between" style="flex-wrap:wrap;">
          <div class="row" style="gap:12px;">
            ${renderAvatar(detail.displayName, detail.avatar_url, 'avatar-lg')}
            <div>
              <h2 style="margin:0;font-size:1.15rem;">${escapeHtml(detail.displayName)}</h2>
              <div class="tiny" style="color:var(--charcoal);margin-top:2px;">📍 ${escapeHtml(detail.manual_location)} · ${escapeHtml(detail.baby_stage_label)}</div>
              <div class="tiny">${detail.member_count} ${detail.member_count === 1 ? 'integrante' : 'integrantes'}</div>
            </div>
          </div>

          ${
            !isMe
              ? `<div class="row">
                   ${
                     detail.friendship_status === 'ACCEPTED'
                       ? `<div class="menu-wrap">
                            <button type="button" class="btn btn-soft btn-sm" data-menu-toggle="fp-friend-menu">
                              <span>Amistad ✓</span>
                              <span class="material-symbols-rounded" style="font-size:16px;">keyboard_arrow_down</span>
                            </button>
                            <div class="dropdown-menu" data-menu-panel="fp-friend-menu" hidden>
                              <button type="button" class="dropdown-item danger" data-fp-remove-friend="${escapeHtml(detail.friendship_id || '')}">
                                <span class="material-symbols-rounded" style="font-size:17px;">person_remove</span>
                                Eliminar amistad
                              </button>
                            </div>
                          </div>
                          <button type="button" class="btn btn-deep btn-sm" data-friend-chat="${escapeHtml(detail.family_id)}">Chatear</button>`
                       : detail.friendship_status === 'PENDING' && detail.is_incoming_request
                         ? `<button type="button" class="btn btn-deep btn-sm" data-resp-friend="${escapeHtml(detail.friendship_id)}" data-accept="true">Aceptar amistad</button>`
                         : detail.friendship_status === 'PENDING' && detail.friendship_id
                           ? `<button type="button" class="btn btn-text-danger btn-sm" data-resp-friend="${escapeHtml(detail.friendship_id)}" data-accept="false">Deshacer solicitud</button>`
                           : `<button type="button" class="btn btn-deep btn-sm" data-send-friend-req="${escapeHtml(detail.family_id)}">Agregar amistad</button>`
                   }
                 </div>`
              : ''
          }
        </div>

        ${
          detail.pinnedRecipes?.length
            ? `<div class="stack-sm">
                 <strong style="font-size:0.9rem;">📌 Recetas fijadas compartidas</strong>
                 ${detail.pinnedRecipes
                   .map(
                     (r) => `
                   <div class="card" style="background:var(--bg);box-shadow:none;padding:10px 12px;">
                     <div style="font-weight:700;font-size:0.88rem;">${escapeHtml(r.title)}</div>
                     <div class="tiny" style="margin-top:2px;">Por ${escapeHtml(r.author_name)} · 👍 ${r.upvotes_count}</div>
                   </div>
                 `
                   )
                   .join('')}
               </div>`
            : ''
        }

        <div class="stack-sm">
          <strong style="font-size:0.9rem;">🎁 Donaciones activas (${detail.donations?.length || 0})</strong>
          ${
            !detail.donations?.length
              ? `<div class="muted">No tiene donaciones activas en este momento.</div>`
              : detail.donations
                  .map(
                    (d) => `
                  <div class="card row-between" style="background:var(--bg);box-shadow:none;padding:10px 12px;">
                    <div>
                      <div style="font-weight:700;font-size:0.9rem;">${escapeHtml(d.title)}</div>
                      <div class="tiny">${escapeHtml(d.category)} · ${d.quantity} disp.</div>
                    </div>
                    <span class="pill pill-green">Disponible</span>
                  </div>
                `
                  )
                  .join('')
          }
        </div>

        <div class="stack-sm">
          <strong style="font-size:0.9rem;">💬 Publicaciones recientes (${detail.communityPosts?.length || 0})</strong>
          ${
            !detail.communityPosts?.length
              ? `<div class="muted">Sin publicaciones visibles.</div>`
              : detail.communityPosts
                  .slice(0, 6)
                  .map(
                    (p) => `
                  <div class="card stack-sm" style="background:var(--bg);box-shadow:none;padding:12px;">
                    <div class="tiny"><strong>${escapeHtml(p.displayAuthorName)}</strong> · ${escapeHtml(p.relativeTime)}</div>
                    <div style="font-size:0.9rem;">${nl2brSafe(p.content)}</div>
                    <div class="row" style="gap:14px;">
                      <button type="button" class="btn btn-sm" style="background:transparent;padding:2px 4px;color:${p.isLikedByMe ? 'var(--coral-heart)' : 'var(--gray)'};" data-fp-like-post="${escapeHtml(p.id)}">
                        <span class="material-symbols-rounded ${p.isLikedByMe ? 'filled' : ''}" style="font-size:17px;">favorite</span>
                        <span>${p.likes_count || 0}</span>
                      </button>
                      <span class="tiny">${p.comments?.length || 0} comentarios</span>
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
  const familyName = state.myFamily?.family_name || 'Mi hogar';
  return `
    <div class="modal-backdrop">
      <div class="modal-card stack-md">
        <div class="row-between">
          <h3 style="margin:0;">Hogar y Cuenta Compartida</h3>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>

        <div class="card card-lavender stack-sm">
          <div style="font-weight:800;">${escapeHtml(familyName)}</div>
          <div class="tiny" style="color:var(--charcoal);">Miembros: ${state.householdMembers.map((m) => escapeHtml(m.full_name)).join(', ') || escapeHtml(state.currentUser.full_name)}</div>
        </div>

        <form id="create-invite-form" class="stack-sm">
          <label class="field-label">Invitar a tu pareja (correo opcional)</label>
          <div class="row">
            <input class="input" type="email" name="invitedEmail" placeholder="pareja@correo.com (opcional)" />
            <button type="submit" class="btn btn-deep btn-sm">Generar código</button>
          </div>
        </form>

        ${
          state.sentInvitations.length
            ? `<div class="stack-sm">
                 <strong style="font-size:0.86rem;">Códigos activos</strong>
                 ${state.sentInvitations
                   .map(
                     (inv) => `
                   <div class="card row-between" style="background:var(--bg);box-shadow:none;padding:10px 12px;">
                     <div>
                       <div style="font-weight:800;letter-spacing:0.06em;color:var(--lavender-dark);">${escapeHtml(inv.invite_code)}</div>
                       <div class="tiny">${inv.invited_email ? `Para ${escapeHtml(inv.invited_email)}` : 'Código abierto de invitación'}</div>
                     </div>
                     <div class="row" style="gap:4px;">
                       <button type="button" class="btn btn-soft btn-sm" data-copy-code="${escapeHtml(inv.invite_code)}">Copiar</button>
                       <button type="button" class="icon-btn" style="color:var(--coral-alert);" data-revoke-invite="${escapeHtml(inv.id)}" title="Revocar">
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
          <label class="field-label">¿Ya tienes un código de tu pareja?</label>
          <div class="row">
            <input class="input" type="text" name="inviteCode" placeholder="Ej. WAWI-7K3P" required />
            <button type="submit" class="btn btn-soft btn-sm">Unirme</button>
          </div>
        </form>

        <div class="divider"></div>

        <button type="button" class="btn btn-danger-outline" id="leave-family-btn">
          Salir de este hogar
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
          <h3 style="margin:0;">Notificaciones</h3>
          <div class="row" style="gap:6px;">
            ${list.some((n) => !n.is_read) ? `<button type="button" class="text-link" id="notif-mark-all-btn">Marcar leídas</button>` : ''}
            ${list.length ? `<button type="button" class="text-link" style="color:var(--coral-alert);" id="notif-clear-all-btn">Limpiar</button>` : ''}
            <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
          </div>
        </div>

        ${
          list.length === 0
            ? `<div style="text-align:center;padding:28px;">
                 <div style="font-size:2rem;margin-bottom:6px;">🔔</div>
                 <div style="font-weight:700;">Estás al día</div>
                 <div class="muted" style="margin-top:4px;">Aquí verás mensajes, solicitudes de donación y nuevas amistades.</div>
               </div>`
            : `<div class="stack-sm">
                 ${list
                   .map(
                     (n) => `
                   <div class="card row-between" style="cursor:pointer;background:${n.is_read ? '#FFFFFF' : 'var(--soft-lavender-elevated)'};border:1px solid ${n.is_read ? 'var(--border-subtle)' : 'var(--lavender)'};padding:12px;" data-click-notif="${escapeHtml(n.id)}">
                     <div>
                       <div class="row" style="gap:6px;">
                         <strong style="font-size:0.9rem;">${escapeHtml(n.title)}</strong>
                         ${!n.is_read ? `<span style="width:8px;height:8px;border-radius:50%;background:var(--coral-alert);display:inline-block;"></span>` : ''}
                       </div>
                       <div class="muted" style="font-size:0.84rem;margin-top:2px;">${escapeHtml(n.body)}</div>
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

export function bindSocialModals(modalRoot) {
  modalRoot.querySelector('#edit-post-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      await updatePost(f.postId.value, f.content.value, f.audience.value);
      closeModal();
      showToast('Publicación actualizada.');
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
        showToast('Solicitud de amistad enviada.');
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
        showToast(accept ? 'Amistad aceptada.' : 'Solicitud retirada.');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  modalRoot.querySelectorAll('[data-fp-remove-friend]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const fid = btn.getAttribute('data-fp-remove-friend');
      if (!fid || !confirm('¿Seguro que deseas eliminar esta amistad?')) return;
      try {
        await respondFriendRequest(fid, false);
        showToast('Amistad eliminada.');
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
      showToast('Código de invitación generado.');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  modalRoot.querySelectorAll('[data-copy-code]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await navigator.clipboard.writeText(btn.getAttribute('data-copy-code'));
      showToast('Código copiado al portapapeles.');
    });
  });

  modalRoot.querySelectorAll('[data-revoke-invite]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await revokeFamilyInvitation(btn.getAttribute('data-revoke-invite'));
      showToast('Invitación revocada.');
    });
  });

  modalRoot.querySelector('#join-invite-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await acceptFamilyInvitation(e.target.inviteCode.value);
      closeModal();
      showToast('Te uniste al hogar compartido.');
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
      if (n.room_id) {
        patchState({ activeTab: 'chat', activeRoomId: n.room_id });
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
}
