import {
  deleteChatMessage,
  hideChatRoom,
  loadFamilyPublicProfile,
  loadRoomMessages,
  refreshConversations,
  restoreChatRoom,
  sendChatMessage,
} from '../api.js';
import { openModal, patchState, showToast, state } from '../state.js';
import { renderAvatar, renderThreeDotMenu } from '../ui.js';
import { escapeHtml } from '../utils.js';

function getFilteredConversations() {
  return state.conversations.filter((c) => {
    if (state.chatFilter === 'FRIENDS') return c.isFriendFamilyChat;
    if (state.chatFilter === 'DELIVERIES') return !c.isFriendFamilyChat;
    return true;
  });
}

export function renderChatView() {
  const user = state.currentUser;
  const list = getFilteredConversations();
  const activeRoom = state.conversations.find((c) => c.id === state.activeRoomId) || null;
  const messages = activeRoom ? state.messagesByRoom[activeRoom.id] || [] : [];
  const filterLabels = { ALL: 'Todos', FRIENDS: 'Amistades', DELIVERIES: 'Entregas' };

  return `
    <div class="stack-md">
      ${
        state.lastHiddenRoom
          ? `<div class="info-banner row-between">
               <span>Chat ocultado de tu lista.</span>
               <button type="button" class="text-link" id="restore-hidden-chat-btn">Deshacer</button>
             </div>`
          : ''
      }

      <div class="chat-layout">
        <!-- Conversations List -->
        <div class="card stack-sm ${activeRoom ? 'chat-pane-hidden-mobile' : ''}" style="padding:14px;">
          <div class="row-between">
            <div class="menu-wrap">
              <button type="button" class="btn btn-soft btn-sm" data-menu-toggle="chat-filter-menu">
                <span>${filterLabels[state.chatFilter] || 'Todos'}</span>
                <span class="material-symbols-rounded" style="font-size:16px;">keyboard_arrow_down</span>
              </button>
              <div class="dropdown-menu" data-menu-panel="chat-filter-menu" style="left:0;right:auto;" hidden>
                <button type="button" class="dropdown-item" data-set-chat-filter="ALL">Todos</button>
                <button type="button" class="dropdown-item" data-set-chat-filter="FRIENDS">Amistades</button>
                <button type="button" class="dropdown-item" data-set-chat-filter="DELIVERIES">Entregas</button>
              </div>
            </div>
            <button type="button" class="icon-btn" id="refresh-chats-btn" title="Actualizar chats">
              <span class="material-symbols-rounded" style="font-size:19px;">refresh</span>
            </button>
          </div>

          ${
            list.length === 0
              ? `<div style="text-align:center;padding:30px 10px;">
                   <div style="font-size:1.8rem;margin-bottom:6px;">💭</div>
                   <div style="font-weight:700;">Sin conversaciones aquí</div>
                   <div class="tiny" style="margin-top:4px;">Solicita una donación o escribe a una amistad para iniciar un chat.</div>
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
                             ${escapeHtml(conv.last_message || 'Conversación iniciada')}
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
                   <div style="font-weight:700;font-size:1.05rem;">Selecciona una conversación</div>
                   <div class="muted" style="margin-top:4px;">Aquí coordinarás entregas y hablarás en privado con otras familias.</div>
                 </div>`
              : `
                <div class="row-between" style="padding:12px 16px;background:var(--lavender);color:var(--white);">
                  <div class="row" style="min-width:0;">
                    <button type="button" class="icon-btn" style="color:var(--white);" id="back-chat-list-btn" title="Volver">
                      <span class="material-symbols-rounded">arrow_back</span>
                    </button>
                    <div style="min-width:0;">
                      <div style="font-weight:800;font-size:1rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                        ${escapeHtml(activeRoom.contactName)}
                      </div>
                      ${
                        activeRoom.otherFamilyId
                          ? `<button type="button" class="text-link" style="color:rgba(255,255,255,0.9);font-size:0.74rem;" data-chat-open-family="${escapeHtml(activeRoom.otherFamilyId)}">Ver perfil familiar ›</button>`
                          : ''
                      }
                    </div>
                  </div>
                  ${renderThreeDotMenu(
                    `chat-room-${activeRoom.id}`,
                    `<button type="button" class="dropdown-item danger" data-hide-chat-room="${escapeHtml(activeRoom.id)}">
                       <span class="material-symbols-rounded" style="font-size:17px;">delete_outline</span>
                       Eliminar chat de mi lista
                     </button>`
                  )}
                </div>

                <div style="background:var(--soft-lavender);padding:7px 14px;font-size:0.8rem;font-weight:700;color:var(--charcoal);">
                  ${activeRoom.isFriendFamilyChat ? '💜 ' : '📦 Coordinando: '}${escapeHtml(activeRoom.donation_title)}
                </div>

                <div class="chat-scroll" id="chat-messages-scroll">
                  ${
                    messages.length === 0
                      ? `<div class="muted" style="text-align:center;margin:auto;">Aún no hay mensajes. ¡Saluda primero!</div>`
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
                                       Eliminar mensaje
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
                                    `<button type="button" class="dropdown-item danger" data-del-chat-msg="${escapeHtml(m.id)}">
                                       <span class="material-symbols-rounded" style="font-size:17px;">delete_outline</span>
                                       Eliminar para mí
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
                  <input class="input" type="text" name="content" placeholder="Escribe un mensaje..." autocomplete="off" required />
                  <button type="submit" class="btn btn-deep btn-sm" aria-label="Enviar mensaje">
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
      showToast('Chat restaurado.');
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

  container.querySelectorAll('[data-hide-chat-room]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await hideChatRoom(btn.getAttribute('data-hide-chat-room'));
        showToast('Chat eliminado de tu lista.');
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
