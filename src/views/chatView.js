import {
  acceptDonationRequest,
  deleteChatMessage,
  hideChatRoom,
  loadFamilyPublicProfile,
  loadRoomMessages,
  refreshConversations,
  restoreChatRoom,
  sendChatMessage,
} from '../api.js';
import { tr } from '../i18n.js';
import { openModal, patchState, showToast, state } from '../state.js';
import { renderAvatar, renderModerationMenuItems, renderThreeDotMenu } from '../ui.js';
import { escapeHtml, isBlockedTarget } from '../utils.js';

function getFilteredConversations() {
  return state.conversations
    .filter((c) => !isBlockedTarget(c.otherUserId, c.otherFamilyId, state.blockedUserIds, state.blockedFamilyIds))
    .filter((c) => {
      if (state.chatFilter === 'FRIENDS') return c.isFriendFamilyChat;
      if (state.chatFilter === 'DELIVERIES') return !c.isFriendFamilyChat;
      return true;
    });
}

export function renderChatView() {
  const user = state.currentUser;
  const list = getFilteredConversations();
  const activeRoom =
    list.find((c) => c.id === state.activeRoomId) ||
    state.conversations.find(
      (c) =>
        c.id === state.activeRoomId &&
        !isBlockedTarget(c.otherUserId, c.otherFamilyId, state.blockedUserIds, state.blockedFamilyIds)
    ) ||
    null;
  const messages = activeRoom
    ? (state.messagesByRoom[activeRoom.id] || []).filter((m) => !state.blockedUserIds.includes(m.sender_id))
    : [];
  const filterLabels = {
    ALL: tr('Todos', 'All'),
    FRIENDS: tr('Amistades', 'Friends'),
    DELIVERIES: tr('Entregas', 'Deliveries'),
  };

  let acceptBarHtml = '';
  if (activeRoom && !activeRoom.isFriendFamilyChat && activeRoom.donation_id) {
    const donation = state.donations.find((d) => d.id === activeRoom.donation_id);
    const isDonorSide =
      (user.family_id && activeRoom.donor_family_id === user.family_id) ||
      activeRoom.donor_id === user.id;
    const matchingReq = state.donationRequests.find(
      (r) =>
        r.donation_id === activeRoom.donation_id &&
        (r.requester_id === activeRoom.requester_id ||
          (activeRoom.requester_family_id && r.requester_family_id === activeRoom.requester_family_id))
    );
    const reqAccepted = matchingReq?.status === 'ACCEPTED';
    const isAvailable = donation && donation.status === 'AVAILABLE' && (donation.quantity || 1) > 0;
    const showAcceptBtn = isDonorSide && !reqAccepted && isAvailable;
    if (reqAccepted || (donation && (!isAvailable || showAcceptBtn))) {
      acceptBarHtml = `
        <div class="${reqAccepted ? 'card-green' : ''}" style="padding:8px 14px;border-bottom:1px solid var(--bg);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:${reqAccepted ? 'var(--green-bg)' : '#FFFFFF'};">
          <div style="min-width:0;flex:1;">
            <div style="font-weight:700;font-size:0.82rem;color:${reqAccepted ? 'var(--green-badge)' : 'var(--charcoal)'};">
              ${
                reqAccepted
                  ? tr('✓ Solicitud aceptada', '✓ Request accepted')
                  : !isAvailable
                    ? tr('Donación completada', 'Donation completed')
                    : tr(`Solicitado por ${escapeHtml(activeRoom.contactName)}`, `Requested by ${escapeHtml(activeRoom.contactName)}`)
              }
            </div>
            <div class="tiny">
              ${
                reqAccepted
                  ? tr('Ya puedes coordinar la entrega en persona.', 'You can now arrange the handoff in person.')
                  : !isAvailable
                    ? tr('Ya se entregaron todas las unidades.', 'All units have been handed off.')
                    : (donation?.quantity || 1) > 1
                      ? tr(`Quedan ${donation.quantity} disponibles (al aceptar se restará 1)`, `${donation.quantity} available (accepting reserves 1)`)
                      : tr('Artículo único (al aceptar saldrá de Donaciones)', 'Single item (accepting removes from Donations)')
              }
            </div>
          </div>
          ${
            showAcceptBtn
              ? `<button type="button" class="btn btn-deep btn-sm" style="flex-shrink:0;min-width:120px;" data-chat-accept-req="${escapeHtml(donation.id)}" data-requester-id="${escapeHtml(activeRoom.requester_id || '')}" data-req-id="${escapeHtml(matchingReq?.id || '')}">
                   ${tr('Aceptar solicitud', 'Accept request')}
                 </button>`
              : ''
          }
        </div>
      `;
    }
  }

  return `
    <div class="stack-md">
      ${
        state.lastHiddenRoom
          ? `<div class="info-banner row-between">
               <span>${tr('Chat ocultado de tu lista.', 'Chat hidden from your list.')}</span>
               <button type="button" class="text-link" id="restore-hidden-chat-btn">${tr('Deshacer', 'Undo')}</button>
             </div>`
          : ''
      }

      <div class="chat-layout">
        <!-- Conversations List -->
        <div class="card stack-sm ${activeRoom ? 'chat-pane-hidden-mobile' : ''}" style="padding:14px;">
          <div class="row-between">
            <div class="menu-wrap">
              <button type="button" class="btn btn-soft btn-sm" data-menu-toggle="chat-filter-menu">
                <span>${filterLabels[state.chatFilter] || tr('Todos', 'All')}</span>
                <span class="material-symbols-rounded" style="font-size:16px;">keyboard_arrow_down</span>
              </button>
              <div class="dropdown-menu" data-menu-panel="chat-filter-menu" style="left:0;right:auto;" hidden>
                <button type="button" class="dropdown-item" data-set-chat-filter="ALL">${tr('Todos', 'All')}</button>
                <button type="button" class="dropdown-item" data-set-chat-filter="FRIENDS">${tr('Amistades', 'Friends')}</button>
                <button type="button" class="dropdown-item" data-set-chat-filter="DELIVERIES">${tr('Entregas', 'Deliveries')}</button>
              </div>
            </div>
            <button type="button" class="icon-btn" id="refresh-chats-btn" title="${tr('Actualizar chats', 'Refresh chats')}">
              <span class="material-symbols-rounded" style="font-size:19px;">refresh</span>
            </button>
          </div>

          ${
            list.length === 0
              ? `<div style="text-align:center;padding:30px 10px;">
                   <div style="font-size:1.8rem;margin-bottom:6px;">💭</div>
                   <div style="font-weight:700;">${tr('Sin conversaciones aquí', 'No conversations yet')}</div>
                   <div class="tiny" style="margin-top:4px;">${tr('Solicita una donación o escribe a una amistad para iniciar un chat.', 'Request a donation or message a friend to start chatting.')}</div>
                 </div>`
              : `<div class="stack-sm">
                   ${list
                     .map(
                       (conv) => `
                     <div class="row-between" style="padding:10px;border-radius:14px;cursor:pointer;background:${activeRoom?.id === conv.id ? 'var(--soft-lavender)' : 'var(--bg)'};" data-open-room="${escapeHtml(conv.id)}">
                       <div class="row" style="min-width:0;flex:1;">
                         ${renderAvatar(conv.contactName, null)}
                         <div style="min-width:0;flex:1;">
                           <div class="row-between">
                             <strong style="font-size:0.9rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(conv.contactName)}</strong>
                             <span class="tiny">${escapeHtml(conv.formattedTime)}</span>
                           </div>
                           <div class="tiny" style="color:var(--lavender-dark);font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                             ${conv.isFriendFamilyChat ? '💜' : '📦'} ${escapeHtml(conv.coordinating_item_title || conv.donation_title)}
                           </div>
                           <div class="tiny" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                             ${escapeHtml(conv.last_message || tr('Conversación iniciada', 'Conversation started'))}
                           </div>
                         </div>
                       </div>
                     </div>
                   `
                     )
                     .join('')}
                 </div>`
          }
        </div>

        <!-- Active Chat Thread -->
        <div class="card chat-messages-box ${!activeRoom ? 'chat-pane-hidden-mobile' : ''}">
          ${
            !activeRoom
              ? `<div style="margin:auto;text-align:center;padding:28px;">
                   <div style="font-size:2.3rem;margin-bottom:8px;">💬</div>
                   <div style="font-weight:700;font-size:1.05rem;">${tr('Selecciona una conversación', 'Select a conversation')}</div>
                   <div class="muted" style="margin-top:4px;">${tr('Aquí coordinarás entregas y hablarás en privado con otras familias.', 'Coordinate handoffs and chat privately with other families here.')}</div>
                 </div>`
              : `
                <div class="row-between" style="padding:12px 16px;background:var(--lavender);color:var(--white);">
                  <div class="row" style="min-width:0;">
                    <button type="button" class="icon-btn" style="color:var(--white);" id="back-chat-list-btn" title="${tr('Volver', 'Back')}">
                      <span class="material-symbols-rounded">arrow_back</span>
                    </button>
                    <div style="min-width:0;">
                      <div style="font-weight:800;font-size:1rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                        ${escapeHtml(activeRoom.contactName)}
                      </div>
                      ${
                        activeRoom.otherFamilyId
                          ? `<button type="button" class="text-link" style="color:rgba(255,255,255,0.9);font-size:0.74rem;" data-chat-open-family="${escapeHtml(activeRoom.otherFamilyId)}">${tr('Ver perfil familiar ›', 'View family profile ›')}</button>`
                          : ''
                      }
                    </div>
                  </div>
                  ${renderThreeDotMenu(
                    `chat-room-${activeRoom.id}`,
                    `${renderModerationMenuItems({
                      reportType: 'CHAT_MESSAGE',
                      targetId: activeRoom.id,
                      reportedUserId: activeRoom.otherUserId || '',
                      reportedFamilyId: activeRoom.otherFamilyId || '',
                      preview: `${activeRoom.contactName} — ${activeRoom.coordinating_item_title || activeRoom.donation_title || ''}`,
                      displayName: activeRoom.contactName,
                    })}
                    <button type="button" class="dropdown-item danger" data-hide-chat-room="${escapeHtml(activeRoom.id)}">
                      <span class="material-symbols-rounded" style="font-size:17px;">delete_outline</span>
                      ${tr('Eliminar chat de mi lista', 'Remove chat from list')}
                    </button>`
                  )}
                </div>

                <div style="background:var(--soft-lavender);padding:7px 14px;font-size:0.8rem;font-weight:700;color:var(--charcoal);">
                  ${activeRoom.isFriendFamilyChat ? '💜 ' : tr('📦 Coordinando: ', '📦 Coordinating: ')}${escapeHtml(activeRoom.coordinating_item_title || activeRoom.donation_title)}
                </div>

                ${acceptBarHtml}

                <div class="chat-scroll" id="chat-messages-scroll">
                  ${
                    messages.length === 0
                      ? `<div class="muted" style="text-align:center;margin:auto;">${tr('Aún no hay mensajes. ¡Saluda primero!', 'No messages yet. Say hello!')}</div>`
                      : messages
                          .map(
                            (m) => `
                          <div class="row" style="align-self:${m.isSentByMe ? 'flex-end' : 'flex-start'};max-width:84%;gap:4px;">
                            ${
                              m.isSentByMe
                                ? renderThreeDotMenu(
                                    `msg-${m.id}`,
                                    `<button type="button" class="dropdown-item danger" data-del-chat-msg="${escapeHtml(m.id)}">
                                       <span class="material-symbols-rounded" style="font-size:17px;">delete_outline</span>
                                       ${tr('Eliminar mensaje', 'Delete message')}
                                     </button>`
                                  )
                                : ''
                            }
                            <div class="chat-bubble ${m.isSentByMe ? 'mine' : 'theirs'}">
                              <div>${escapeHtml(m.content)}</div>
                              <div style="font-size:0.68rem;opacity:0.78;text-align:right;margin-top:3px;">${escapeHtml(m.formattedTime)}</div>
                            </div>
                            ${
                              !m.isSentByMe
                                ? renderThreeDotMenu(
                                    `msg-${m.id}`,
                                    `${renderModerationMenuItems({
                                      reportType: 'CHAT_MESSAGE',
                                      targetId: m.id,
                                      reportedUserId: m.sender_id || activeRoom.otherUserId || '',
                                      reportedFamilyId: activeRoom.otherFamilyId || '',
                                      preview: m.content || '',
                                      displayName: m.sender_name || activeRoom.contactName,
                                    })}
                                    <button type="button" class="dropdown-item danger" data-del-chat-msg="${escapeHtml(m.id)}">
                                      <span class="material-symbols-rounded" style="font-size:17px;">delete_outline</span>
                                      ${tr('Eliminar para mí', 'Hide for me')}
                                    </button>`
                                  )
                                : ''
                            }
                          </div>
                        `
                          )
                          .join('')
                  }
                </div>

                <form id="chat-send-form" class="row" style="padding:10px 12px;border-top:1px solid var(--bg);background:var(--white);">
                  <input class="input" type="text" name="content" placeholder="${tr('Escribe un mensaje...', 'Write a message...')}" autocomplete="off" required />
                  <button type="submit" class="btn btn-deep btn-sm" aria-label="${tr('Enviar mensaje', 'Send message')}">
                    <span class="material-symbols-rounded" style="font-size:18px;">send</span>
                  </button>
                </form>
              `
          }
        </div>
      </div>
    </div>
  `;
}

export function bindChatEvents(container) {
  container.querySelectorAll('[data-set-chat-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      patchState({ chatFilter: btn.getAttribute('data-set-chat-filter') });
    });
  });

  container.querySelector('#refresh-chats-btn')?.addEventListener('click', async () => {
    try {
      await refreshConversations();
      if (state.activeRoomId) await loadRoomMessages(state.activeRoomId);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  container.querySelector('#restore-hidden-chat-btn')?.addEventListener('click', async () => {
    if (!state.lastHiddenRoom) return;
    try {
      await restoreChatRoom(state.lastHiddenRoom);
      showToast(tr('Chat restaurado.', 'Chat restored.'));
    } catch (err) {
      showToast(err.message, true);
    }
  });

  container.querySelectorAll('[data-open-room]').forEach((el) => {
    el.addEventListener('click', async () => {
      const roomId = el.getAttribute('data-open-room');
      patchState({ activeRoomId: roomId });
      await loadRoomMessages(roomId);
      const scroller = document.getElementById('chat-messages-scroll');
      if (scroller) scroller.scrollTop = scroller.scrollHeight;
    });
  });

  container.querySelector('#back-chat-list-btn')?.addEventListener('click', () => {
    patchState({ activeRoomId: null });
  });

  container.querySelectorAll('[data-chat-open-family]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await loadFamilyPublicProfile(btn.getAttribute('data-chat-open-family'));
        openModal('family_profile');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-chat-accept-req]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const donationId = btn.getAttribute('data-chat-accept-req');
      const requesterId = btn.getAttribute('data-requester-id') || null;
      const requestId = btn.getAttribute('data-req-id') || null;
      const donation = state.donations.find((d) => d.id === donationId);
      try {
        await acceptDonationRequest(donationId, requesterId, requestId);
        if (state.activeRoomId && donation) {
          const notice = tr(
            `✅ ¡Solicitud aceptada! "${donation.title}" queda apartada para ti.`,
            `✅ Request accepted! "${donation.title}" has been reserved for you.`
          );
          await sendChatMessage(state.activeRoomId, notice);
        }
        showToast(tr('¡Solicitud aceptada!', 'Request accepted!'));
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-hide-chat-room]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await hideChatRoom(btn.getAttribute('data-hide-chat-room'));
        showToast(tr('Chat eliminado de tu lista.', 'Chat removed from your list.'));
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-del-chat-msg]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const msgId = btn.getAttribute('data-del-chat-msg');
      const messages = state.messagesByRoom[state.activeRoomId] || [];
      const target = messages.find((m) => m.id === msgId);
      if (!target) return;
      try {
        await deleteChatMessage(target);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelector('#chat-send-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = e.target.content.value.trim();
    if (!content || !state.activeRoomId) return;
    e.target.content.value = '';
    try {
      await sendChatMessage(state.activeRoomId, content);
      const scroller = document.getElementById('chat-messages-scroll');
      if (scroller) scroller.scrollTop = scroller.scrollHeight;
    } catch (err) {
      showToast(err.message, true);
    }
  });

  const scroller = container.querySelector('#chat-messages-scroll');
  if (scroller) scroller.scrollTop = scroller.scrollHeight;
}
