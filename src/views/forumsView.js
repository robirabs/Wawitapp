import {
  addForumReply,
  createForumThread,
  deleteForumReply,
  deleteForumThread,
  refreshForums,
  toggleForumReplyUpvote,
  togglePinThread,
  toggleThreadUpvote,
  updateForumReply,
  updateForumThread,
} from '../api.js';
import { FORUM_CATEGORIES, resolveForumImage } from '../constants.js';
import { localizeForumCategory, tr } from '../i18n.js';
import { closeModal, openModal, patchState, showToast, state } from '../state.js';
import { renderCommentSection, renderModerationMenuItems, renderThreeDotMenu } from '../ui.js';
import { escapeHtml, isBlockedTarget, nl2brSafe, prioritizeUserForumThreads } from '../utils.js';

function renderThreadCard(thread, currentUser) {
  const canEditOrDelete = Boolean(currentUser && thread.author_id && thread.author_id === currentUser.id);
  const imgUrl = resolveForumImage(thread.image_url);
  const bodyExpanded = Boolean(state.forumExpandedBodies[thread.id]);
  const longBody = (thread.body || '').length > 210 || (thread.body || '').split('\n').length > 4;
  const repliesExpanded = Boolean(state.forumExpandedReplies[thread.id]);
  const sortMode = state.forumSortModes[thread.id] || 'MOST_RELEVANT';
  const showAllReplies = Boolean(state.forumAllRepliesVisible[thread.id]);
  const isHighlighted = state.highlightedThreadId === thread.id;
  const visibleReplies = (thread.replies || []).filter(
    (r) => !state.blockedUserIds.includes(r.author_id)
  );

  const threadMenuItems = canEditOrDelete
    ? `<button type="button" class="dropdown-item" data-edit-thread="${escapeHtml(thread.id)}">
         <span class="material-symbols-rounded" style="font-size:17px;color:var(--lavender-dark);">edit</span>
         ${tr('Editar', 'Edit')}
       </button>
       <button type="button" class="dropdown-item danger" data-delete-thread="${escapeHtml(thread.id)}">
         <span class="material-symbols-rounded" style="font-size:17px;">delete_outline</span>
         ${thread.isRecipeThread ? tr('Eliminar receta', 'Delete recipe') : tr('Eliminar tema', 'Delete thread')}
       </button>`
    : renderModerationMenuItems({
        reportType: 'FORUM_THREAD',
        targetId: thread.id,
        reportedUserId: thread.author_id || '',
        reportedFamilyId: '',
        preview: `${thread.title} — ${thread.body || ''}`,
        displayName: thread.author_name,
      });

  return `
    <article class="card stack-sm" style="${isHighlighted ? 'background:var(--soft-lavender);border:1.5px solid var(--lavender-dark);' : 'background:#FBFBFC;'}" id="thread-${escapeHtml(thread.id)}">
      <div class="row-between">
        <div class="tiny" style="font-weight:600;">
          <strong>${escapeHtml(thread.author_name)}</strong> · ${escapeHtml(thread.relativeTime)}${thread.edited_at ? ` · <span>${tr('Editado', 'Edited')}</span>` : ''}
        </div>
        <div class="row" style="gap:4px;">
          <button type="button" class="icon-btn" title="${thread.isRecipeThread ? tr('Fijar receta en perfil', 'Pin recipe to profile') : tr('Guardar hilo en favoritos', 'Save thread to favorites')}" data-pin-thread="${escapeHtml(thread.id)}" style="color:var(--lavender-dark);">
            <span class="material-symbols-rounded ${thread.isPinnedToProfile ? 'filled' : ''}" style="font-size:20px;">bookmark</span>
          </button>
          ${renderThreeDotMenu(`thread-${thread.id}`, threadMenuItems)}
        </div>
      </div>

      ${imgUrl ? `<img class="forum-thread-cover" src="${escapeHtml(imgUrl)}" alt="${escapeHtml(thread.title)}" loading="lazy" />` : ''}

      <h3 style="margin:2px 0 0;font-size:1.05rem;">${escapeHtml(thread.title)}</h3>

      <div style="font-size:0.93rem;line-height:1.55;" class="${!bodyExpanded && longBody ? 'line-clamp-4' : ''}">
        ${nl2brSafe(thread.body)}
      </div>

      ${
        longBody
          ? `<button type="button" class="text-link" style="align-self:flex-start;" data-toggle-body="${escapeHtml(thread.id)}">
               ${bodyExpanded ? tr('Ver menos', 'Show less') : tr('Ver más', 'Read more')}
             </button>`
          : ''
      }

      <div class="row-between" style="padding-top:4px;">
        <button type="button" class="btn btn-sm" style="background:transparent;padding:4px 8px;color:var(--lavender-dark);" data-upvote-thread="${escapeHtml(thread.id)}">
          <span class="material-symbols-rounded ${thread.isUpvotedByMe ? 'filled' : ''}" style="font-size:17px;">thumb_up</span>
          <span>${tr('Útil', 'Helpful')} (${thread.upvotes_count || 0})</span>
        </button>

        <button type="button" class="text-link" style="color:${repliesExpanded ? 'var(--lavender-dark)' : 'var(--gray)'};" data-toggle-thread-replies="${escapeHtml(thread.id)}">
          ${repliesExpanded ? tr('Ocultar respuestas', 'Hide replies') : `${tr('Responder', 'Replies')} (${visibleReplies.length})`}
        </button>
      </div>

      ${
        repliesExpanded
          ? renderCommentSection({
              scopeKey: `thread-${thread.id}`,
              comments: visibleReplies,
              sortMode,
              showAll: showAllReplies,
              currentUserId: currentUser.id,
              relevanceFn: (r) => r.upvotes_count || 0,
              likeAttr: `data-upvote-reply="${escapeHtml(thread.id)}" data-reply-id`,
              deleteAttr: `data-delete-reply="${escapeHtml(thread.id)}" data-del-reply-id`,
              editAttr: `data-edit-forum-reply="${escapeHtml(thread.id)}" data-edit-reply-id`,
              reportType: 'FORUM_REPLY',
              sortAttr: `data-sort-thread="${escapeHtml(thread.id)}" data-sort-mode`,
              toggleAllAttr: `data-toggle-all-thread="${escapeHtml(thread.id)}" data-toggle-dir`,
              submitAttr: `data-submit-reply="${escapeHtml(thread.id)}"`,
              placeholder: tr('Escribe tu consejo o respuesta...', 'Write your tip or reply...'),
              emptyText: tr('Aún no hay respuestas en este tema.', 'No replies in this thread yet.'),
            })
          : ''
      }
    </article>
  `;
}

export function renderForumsView() {
  const user = state.currentUser;
  const query = state.forumSearchQuery.trim().toLowerCase();
  const catId = state.selectedForumCategoryId;

  const nonBlockedThreads = state.threads.filter(
    (t) => !isBlockedTarget(t.author_id, null, state.blockedUserIds, state.blockedFamilyIds)
  );
  const filtered = nonBlockedThreads.filter((t) => {
    const matchCat = !catId || t.category_id === catId;
    const matchQuery = !query || t.title.toLowerCase().includes(query) || t.body.toLowerCase().includes(query);
    return matchCat && matchQuery;
  });

  const { userThreads, teamThreads, combined } = prioritizeUserForumThreads(filtered);
  const rawSelectedCat = FORUM_CATEGORIES.find((c) => c.id === catId);
  const selectedCat = rawSelectedCat ? localizeForumCategory(rawSelectedCat) : null;

  return `
    <div class="stack-md">
      <div class="row-between" style="flex-wrap:wrap;">
        <input class="input" type="search" id="forum-search-input" value="${escapeHtml(state.forumSearchQuery)}" placeholder="${tr('🔍 Buscar temas de salud, recetas o sueño...', '🔍 Search health, recipes, or sleep topics...')}" style="max-width:440px;background:var(--white);" />
        <div class="row">
          <button type="button" class="btn btn-outline btn-sm" id="refresh-forums-btn" title="${tr('Actualizar', 'Refresh')}">
            <span class="material-symbols-rounded" style="font-size:16px;">refresh</span>
          </button>
          <button type="button" class="btn btn-deep btn-sm" id="open-create-thread-btn">
            <span class="material-symbols-rounded" style="font-size:17px;">add</span>
            ${tr('Nuevo tema', 'New topic')}
          </button>
        </div>
      </div>

      ${
        !selectedCat
          ? `
            <div class="stack-sm">
              <h2 style="margin:4px 0 0;font-size:1.2rem;">${tr('Categorías Destacadas', 'Featured Categories')}</h2>
              <div class="grid-2">
                ${FORUM_CATEGORIES.map((rawCat) => {
                  const cat = localizeForumCategory(rawCat);
                  const count = nonBlockedThreads.filter((t) => t.category_id === cat.id).length;
                  return `
                    <div class="forum-category-card" data-select-forum-cat="${escapeHtml(cat.id)}">
                      <div class="row-between">
                        <span style="font-size:26px;">${cat.emoji}</span>
                        <span class="pill" style="background:var(--lavender);color:var(--white);">${count} ${tr('temas', 'topics')}</span>
                      </div>
                      <div>
                        <div style="font-weight:800;font-size:0.95rem;line-height:1.25;">${escapeHtml(cat.title)}</div>
                        <div class="muted" style="font-size:0.8rem;margin-top:4px;line-height:1.35;">${escapeHtml(cat.description)}</div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <div class="stack-sm">
              <h2 style="margin:6px 0 0;font-size:1.2rem;">${tr('Hilos Recientes y Destacados', 'Recent & Popular Threads')}</h2>
              ${
                userThreads.length === 0
                  ? `<div class="card" style="text-align:center;padding:24px;">
                       <div style="font-weight:700;">${tr('Aún no hay hilos creados por usuarios', 'No user threads yet')}</div>
                       <div class="muted" style="margin-top:4px;">${tr('Pulsa "Nuevo tema" para abrir el primer debate de la comunidad.', 'Press "New topic" to start the first community discussion.')}</div>
                     </div>`
                  : userThreads.map((t) => renderThreadCard(t, user)).join('')
              }
            </div>

            ${
              teamThreads.length
                ? `<div class="stack-sm">
                     <h3 style="margin:6px 0 0;color:var(--lavender-dark);">${tr('Guías del Equipo Wawitapp', 'Wawitapp Editorial Guides')}</h3>
                     ${teamThreads.map((t) => renderThreadCard(t, user)).join('')}
                   </div>`
                : ''
            }
          `
          : `
            <div class="card card-lavender row-between" style="flex-wrap:wrap;">
              <div class="row">
                <button type="button" class="btn btn-soft btn-sm" id="back-forum-cats-btn">
                  <span class="material-symbols-rounded" style="font-size:17px;">arrow_back</span>
                  ${tr('Categorías', 'Categories')}
                </button>
                <span style="font-weight:800;">${selectedCat.emoji} ${escapeHtml(selectedCat.title)}</span>
              </div>
              <span class="pill pill-lavender">${combined.length} ${tr('temas', 'topics')}</span>
            </div>

            ${
              combined.length === 0
                ? `<div class="card" style="text-align:center;padding:28px;">${tr('No hay temas con esa búsqueda en esta categoría.', 'No topics matching your search in this category.')}</div>`
                : combined.map((t) => renderThreadCard(t, user)).join('')
            }
          `
      }
    </div>
  `;
}

export function renderCreateForumThreadModal() {
  const preselected = state.selectedForumCategoryId || FORUM_CATEGORIES[0].id;
  return `
    <div class="modal-backdrop">
      <div class="modal-card">
        <div class="row-between" style="margin-bottom:12px;">
          <h3 style="margin:0;">${tr('Crear nuevo hilo en Foros', 'Create new Forum topic')}</h3>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>
        <form id="create-forum-thread-form" class="stack-md">
          <div class="field-group">
            <label class="field-label">${tr('Categoría *', 'Category *')}</label>
            <select class="select" name="categoryId" required>
              ${FORUM_CATEGORIES.map((raw) => {
                const c = localizeForumCategory(raw);
                return `<option value="${escapeHtml(c.id)}" ${c.id === preselected ? 'selected' : ''}>${c.emoji} ${escapeHtml(c.title)}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="field-group">
            <label class="field-label">${tr('Título del tema *', 'Topic title *')}</label>
            <input class="input" type="text" name="title" placeholder="${tr('Ej. Ideas prácticas para esta etapa', 'e.g. Practical tips for this stage')}" required />
          </div>
          <div class="field-group">
            <label class="field-label">${tr('Contenido / Paso a paso *', 'Content / Details *')}</label>
            <textarea class="textarea" name="body" placeholder="${tr('Comparte tu pregunta, experiencia o receta...', 'Share your question, experience, or recipe...')}" required></textarea>
          </div>
          <div class="field-group">
            <label class="field-label">${tr('Agregar foto del tema (opcional)', 'Add photo (optional)')}</label>
            <input class="input" type="file" id="forum-thread-file" accept="image/*" style="padding:8px;" />
          </div>
          <div class="row-between" style="justify-content:flex-end;">
            <button type="button" class="btn btn-soft" data-close-modal="true">${tr('Cancelar', 'Cancel')}</button>
            <button type="submit" class="btn btn-deep" id="create-forum-submit">${tr('Publicar hilo', 'Publish topic')}</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function renderEditForumThreadModal(thread) {
  if (!thread) return '';
  return `
    <div class="modal-backdrop">
      <div class="modal-card">
        <div class="row-between" style="margin-bottom:12px;">
          <h3 style="margin:0;">${tr('Editar hilo del foro', 'Edit forum topic')}</h3>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>
        <form id="edit-forum-thread-form" class="stack-md">
          <input type="hidden" name="threadId" value="${escapeHtml(thread.id)}" />
          <div class="field-group">
            <label class="field-label">${tr('Título del tema *', 'Topic title *')}</label>
            <input class="input" type="text" name="title" value="${escapeHtml(thread.title)}" required />
          </div>
          <div class="field-group">
            <label class="field-label">${tr('Contenido *', 'Content *')}</label>
            <textarea class="textarea" name="body" required>${escapeHtml(thread.body)}</textarea>
          </div>
          <div class="row-between" style="justify-content:flex-end;">
            <button type="button" class="btn btn-soft" data-close-modal="true">${tr('Cancelar', 'Cancel')}</button>
            <button type="submit" class="btn btn-deep" id="edit-forum-thread-submit">${tr('Guardar cambios', 'Save changes')}</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function renderEditForumReplyModal(reply) {
  if (!reply) return '';
  return `
    <div class="modal-backdrop">
      <div class="modal-card">
        <div class="row-between" style="margin-bottom:12px;">
          <h3 style="margin:0;">${tr('Editar comentario', 'Edit reply')}</h3>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>
        <form id="edit-forum-reply-form" class="stack-md">
          <input type="hidden" name="replyId" value="${escapeHtml(reply.id)}" />
          <div class="field-group">
            <label class="field-label">${tr('Comentario *', 'Comment *')}</label>
            <textarea class="textarea" name="content" required>${escapeHtml(reply.content)}</textarea>
          </div>
          <div class="row-between" style="justify-content:flex-end;">
            <button type="button" class="btn btn-soft" data-close-modal="true">${tr('Cancelar', 'Cancel')}</button>
            <button type="submit" class="btn btn-deep" id="edit-forum-reply-submit">${tr('Guardar cambios', 'Save changes')}</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function bindForumsEvents(container) {
  const search = container.querySelector('#forum-search-input');
  search?.addEventListener('input', () => {
    patchState({ forumSearchQuery: search.value });
  });

  container.querySelector('#refresh-forums-btn')?.addEventListener('click', async () => {
    try {
      await refreshForums();
      showToast(tr('Foros actualizados.', 'Forums refreshed.'));
    } catch (err) {
      showToast(err.message, true);
    }
  });

  container.querySelector('#open-create-thread-btn')?.addEventListener('click', () => {
    openModal('create_forum_thread');
  });

  container.querySelectorAll('[data-select-forum-cat]').forEach((card) => {
    card.addEventListener('click', () => {
      patchState({ selectedForumCategoryId: card.getAttribute('data-select-forum-cat'), highlightedThreadId: null });
    });
  });

  container.querySelector('#back-forum-cats-btn')?.addEventListener('click', () => {
    patchState({ selectedForumCategoryId: null, highlightedThreadId: null });
  });

  container.querySelectorAll('[data-toggle-body]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-body');
      patchState({
        forumExpandedBodies: { ...state.forumExpandedBodies, [id]: !state.forumExpandedBodies[id] },
      });
    });
  });

  container.querySelectorAll('[data-pin-thread]').forEach((btn) => {
    btn.addEventListener('click', () => togglePinThread(btn.getAttribute('data-pin-thread')));
  });

  container.querySelectorAll('[data-upvote-thread]').forEach((btn) => {
    btn.addEventListener('click', () => toggleThreadUpvote(btn.getAttribute('data-upvote-thread')));
  });

  container.querySelectorAll('[data-edit-thread]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const thread = state.threads.find((t) => t.id === btn.getAttribute('data-edit-thread'));
      if (thread) openModal('edit_forum_thread', thread);
    });
  });

  container.querySelectorAll('[data-delete-thread]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-delete-thread');
      if (!confirm(tr('¿Eliminar este tema permanentemente del foro?', 'Delete this topic permanently from forums?'))) return;
      try {
        await deleteForumThread(id);
        showToast(tr('Hilo eliminado del foro.', 'Thread deleted from forum.'));
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-toggle-thread-replies]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-thread-replies');
      patchState({
        forumExpandedReplies: { ...state.forumExpandedReplies, [id]: !state.forumExpandedReplies[id] },
      });
    });
  });

  container.querySelectorAll('[data-sort-thread]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-sort-thread');
      const mode = btn.getAttribute('data-sort-mode');
      patchState({
        forumSortModes: { ...state.forumSortModes, [id]: mode },
        forumAllRepliesVisible: { ...state.forumAllRepliesVisible, [id]: mode === 'ALL_COMMENTS' },
      });
    });
  });

  container.querySelectorAll('[data-toggle-all-thread]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-all-thread');
      const expand = btn.getAttribute('data-toggle-dir') === 'expand';
      patchState({ forumAllRepliesVisible: { ...state.forumAllRepliesVisible, [id]: expand } });
    });
  });

  container.querySelectorAll('[data-submit-reply]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = form.getAttribute('data-submit-reply');
      const txt = form.comment.value.trim();
      if (!txt) return;
      try {
        await addForumReply(id, txt);
        form.comment.value = '';
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-upvote-reply]').forEach((btn) => {
    btn.addEventListener('click', () => {
      toggleForumReplyUpvote(btn.getAttribute('data-upvote-reply'), btn.getAttribute('data-reply-id'));
    });
  });

  container.querySelectorAll('[data-edit-forum-reply]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const threadId = btn.getAttribute('data-edit-forum-reply');
      const replyId = btn.getAttribute('data-edit-reply-id');
      const thread = state.threads.find((t) => t.id === threadId);
      const reply = thread?.replies?.find((r) => r.id === replyId);
      if (reply) openModal('edit_forum_reply', reply);
    });
  });

  container.querySelectorAll('[data-delete-reply]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await deleteForumReply(btn.getAttribute('data-del-reply-id'));
        showToast(tr('Respuesta eliminada.', 'Reply deleted.'));
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

export function bindForumModals(modalRoot) {
  modalRoot.querySelector('#create-forum-thread-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const btn = modalRoot.querySelector('#create-forum-submit');
    btn.disabled = true;
    btn.textContent = tr('Publicando...', 'Publishing...');
    try {
      const fileInput = modalRoot.querySelector('#forum-thread-file');
      await createForumThread({
        categoryId: form.categoryId.value,
        title: form.title.value,
        body: form.body.value,
        imageFile: fileInput?.files?.[0] || null,
      });
      closeModal();
      showToast(tr('Hilo publicado en el foro.', 'Topic published to forum.'));
    } catch (err) {
      showToast(err.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = tr('Publicar hilo', 'Publish topic');
    }
  });

  modalRoot.querySelector('#edit-forum-thread-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const btn = modalRoot.querySelector('#edit-forum-thread-submit');
    btn.disabled = true;
    try {
      await updateForumThread(form.threadId.value, form.title.value, form.body.value);
      closeModal();
      showToast(tr('Hilo actualizado.', 'Thread updated.'));
    } catch (err) {
      showToast(err.message, true);
    } finally {
      btn.disabled = false;
    }
  });

  modalRoot.querySelector('#edit-forum-reply-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const btn = modalRoot.querySelector('#edit-forum-reply-submit');
    btn.disabled = true;
    try {
      await updateForumReply(form.replyId.value, form.content.value);
      closeModal();
      showToast(tr('Comentario actualizado.', 'Comment updated.'));
    } catch (err) {
      showToast(err.message, true);
    } finally {
      btn.disabled = false;
    }
  });
}
