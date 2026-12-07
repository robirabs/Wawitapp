import {
  addComment,
  deleteComment,
  deletePost,
  loadFamilyPublicProfile,
  publishPost,
  refreshPosts,
  toggleCommentLike,
  togglePostLike,
  updatePost,
} from '../api.js';
import { openModal, patchState, showToast, state } from '../state.js';
import { renderAvatar, renderCommentSection, renderThreeDotMenu } from '../ui.js';
import { escapeHtml, locationProximityTier, nl2brSafe } from '../utils.js';

let postDraft = '';

function getVisiblePosts() {
  const user = state.currentUser;
  if (!user) return [];
  const friendFamilyIds = new Set(state.friendFamilies.map((f) => f.family_id));
  const userCity = user.manual_location || '';

  return state.posts
    .filter((p) => {
      if (state.communityFilter === 'FRIENDS') {
        const isMine = p.author_id === user.id || (user.family_id && p.family_id === user.family_id);
        return isMine || (p.family_id && friendFamilyIds.has(p.family_id));
      }
      return true;
    })
    .sort((a, b) => {
      const tierA = locationProximityTier(userCity, a.resolvedLocation);
      const tierB = locationProximityTier(userCity, b.resolvedLocation);
      if (tierA !== tierB) return tierA - tierB;
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });
}

export function renderCommunityView() {
  const user = state.currentUser;
  const posts = getVisiblePosts();
  const audienceLabel = state.communityAudience === 'FRIENDS' ? 'Solo amistades' : 'Toda la comunidad';
  const audienceIcon = state.communityAudience === 'FRIENDS' ? 'lock' : 'public';

  return `
    <div class="stack-md">
      <!-- Composer -->
      <div class="card stack-sm">
        <div class="row" style="align-items:flex-start;">
          ${renderAvatar(user.full_name, user.avatar_url)}
          <form id="community-composer-form" class="stack-sm" style="flex:1;">
            <textarea class="textarea" id="community-post-input" placeholder="¿Qué consejo o experiencia quieres compartir hoy, ${escapeHtml(user.full_name.split(' ')[0])}?" style="min-height:76px;">${escapeHtml(postDraft)}</textarea>
            <div class="row-between" style="flex-wrap:wrap;">
              <div class="menu-wrap">
                <button type="button" class="btn btn-soft btn-sm" data-menu-toggle="composer-audience">
                  <span class="material-symbols-rounded" style="font-size:16px;">${audienceIcon}</span>
                  <span>${audienceLabel}</span>
                  <span class="material-symbols-rounded" style="font-size:16px;">keyboard_arrow_down</span>
                </button>
                <div class="dropdown-menu" data-menu-panel="composer-audience" style="left:0;right:auto;" hidden>
                  <button type="button" class="dropdown-item" data-set-audience="PUBLIC">
                    <span class="material-symbols-rounded" style="font-size:17px;">public</span>
                    <span>Toda la comunidad</span>
                  </button>
                  <button type="button" class="dropdown-item" data-set-audience="FRIENDS">
                    <span class="material-symbols-rounded" style="font-size:17px;">lock</span>
                    <span>Solo amistades</span>
                  </button>
                </div>
              </div>
              <button type="submit" class="btn btn-deep btn-sm">
                <span class="material-symbols-rounded" style="font-size:17px;">send</span>
                Publicar
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Filter Bar -->
      <div class="row-between" style="flex-wrap:wrap;">
        <div class="chips-bar">
          <button type="button" class="chip ${state.communityFilter === 'ALL' ? 'active' : ''}" data-community-filter="ALL">Todo el muro</button>
          <button type="button" class="chip ${state.communityFilter === 'FRIENDS' ? 'active' : ''}" data-community-filter="FRIENDS">Solo amistades</button>
        </div>
        <button type="button" class="btn btn-outline btn-sm" id="refresh-community-btn">
          <span class="material-symbols-rounded" style="font-size:16px;">refresh</span>
          Actualizar
        </button>
      </div>

      ${
        posts.length === 0
          ? `<div class="card" style="text-align:center;padding:34px 18px;">
               <div style="font-size:2rem;margin-bottom:6px;">💬</div>
               <div style="font-weight:700;">Aún no hay publicaciones aquí</div>
               <div class="muted" style="margin-top:4px;">Publica el primer mensaje para compartir con tu ciudad y amistades.</div>
             </div>`
          : posts
              .map((post) => {
                const canModify =
                  post.author_id === user.id || (user.family_id && post.family_id === user.family_id);
                const commentsOpen = Boolean(state.communityExpandedComments[post.id]);
                const sortMode = state.communitySortModes[post.id] || 'MOST_RELEVANT';
                const showAll = Boolean(state.communityAllCommentsVisible[post.id]);

                return `
                  <article class="card stack-sm" data-post-id="${escapeHtml(post.id)}">
                    <div class="row-between" style="align-items:flex-start;">
                      <div class="row" style="min-width:0;">
                        <button type="button" style="border:none;background:none;padding:0;" data-open-family-id="${escapeHtml(post.family_id || '')}">
                          ${renderAvatar(post.displayAuthorName, post.author_avatar_url)}
                        </button>
                        <div style="min-width:0;">
                          <div class="row" style="gap:6px;flex-wrap:wrap;">
                            <button type="button" class="text-link" style="color:var(--charcoal);font-size:0.95rem;" data-open-family-id="${escapeHtml(post.family_id || '')}">
                              ${escapeHtml(post.displayAuthorName)}
                            </button>
                            ${post.audience === 'FRIENDS' ? `<span class="pill pill-lavender"><span class="material-symbols-rounded" style="font-size:12px;">lock</span> Amistades</span>` : ''}
                            ${post.edited_at ? `<span class="tiny">· Editado</span>` : ''}
                          </div>
                          <div class="tiny">
                            ${post.resolvedLocation ? `📍 ${escapeHtml(post.resolvedLocation)} · ` : ''}${escapeHtml(post.relativeTime)}
                          </div>
                        </div>
                      </div>
                      ${
                        canModify
                          ? renderThreeDotMenu(
                              `post-${post.id}`,
                              `<button type="button" class="dropdown-item" data-edit-post="${escapeHtml(post.id)}">
                                 <span class="material-symbols-rounded" style="font-size:17px;color:var(--lavender-dark);">edit</span>
                                 Editar publicación
                               </button>
                               <button type="button" class="dropdown-item danger" data-delete-post="${escapeHtml(post.id)}">
                                 <span class="material-symbols-rounded" style="font-size:17px;">delete_outline</span>
                                 Eliminar
                               </button>`
                            )
                          : ''
                      }
                    </div>

                    <div style="font-size:0.95rem;line-height:1.55;">${nl2brSafe(post.content)}</div>

                    <div class="row" style="gap:20px;padding-top:4px;">
                      <button type="button" class="btn btn-sm" style="background:transparent;padding:4px 6px;color:${post.isLikedByMe ? 'var(--coral-heart)' : 'var(--gray)'};" data-like-post="${escapeHtml(post.id)}">
                        <span class="material-symbols-rounded ${post.isLikedByMe ? 'filled' : ''}" style="font-size:19px;">favorite</span>
                        <span>${post.likes_count || 0}</span>
                      </button>

                      <button type="button" class="btn btn-sm" style="background:transparent;padding:4px 6px;color:${commentsOpen ? 'var(--lavender-dark)' : 'var(--gray)'};" data-toggle-post-comments="${escapeHtml(post.id)}">
                        <span class="material-symbols-rounded" style="font-size:19px;">chat_bubble_outline</span>
                        <span>${post.comments_count || 0} comentarios</span>
                      </button>
                    </div>

                    ${
                      commentsOpen
                        ? renderCommentSection({
                            scopeKey: `post-${post.id}`,
                            comments: post.comments || [],
                            sortMode,
                            showAll,
                            currentUserId: user.id,
                            relevanceFn: (c) => (c.likes_count || 0) * 2 + (c.author_id === post.author_id ? 1 : 0),
                            likeAttr: `data-like-comment="${escapeHtml(post.id)}" data-comment-id`,
                            deleteAttr: `data-delete-comment="${escapeHtml(post.id)}" data-del-comment-id`,
                            sortAttr: `data-sort-post="${escapeHtml(post.id)}" data-sort-mode`,
                            toggleAllAttr: `data-toggle-all-post="${escapeHtml(post.id)}" data-toggle-dir`,
                            submitAttr: `data-submit-comment="${escapeHtml(post.id)}"`,
                          })
                        : ''
                    }
                  </article>
                `;
              })
              .join('')
      }
    </div>
  `;
}

export function bindCommunityEvents(container) {
  const input = container.querySelector('#community-post-input');
  input?.addEventListener('input', () => {
    postDraft = input.value;
  });

  container.querySelectorAll('[data-set-audience]').forEach((btn) => {
    btn.addEventListener('click', () => {
      patchState({ communityAudience: btn.getAttribute('data-set-audience') });
    });
  });

  container.querySelector('#community-composer-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = postDraft.trim();
    if (!content) return;
    try {
      await publishPost(content, state.communityAudience);
      postDraft = '';
      showToast('Publicación compartida en Comunidad.');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  container.querySelectorAll('[data-community-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      patchState({ communityFilter: btn.getAttribute('data-community-filter') });
    });
  });

  container.querySelector('#refresh-community-btn')?.addEventListener('click', async () => {
    try {
      await refreshPosts();
      showToast('Muro actualizado.');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  container.querySelectorAll('[data-like-post]').forEach((btn) => {
    btn.addEventListener('click', () => togglePostLike(btn.getAttribute('data-like-post')));
  });

  container.querySelectorAll('[data-toggle-post-comments]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-post-comments');
      patchState({
        communityExpandedComments: {
          ...state.communityExpandedComments,
          [id]: !state.communityExpandedComments[id],
        },
      });
    });
  });

  container.querySelectorAll('[data-sort-post]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const postId = btn.getAttribute('data-sort-post');
      const mode = btn.getAttribute('data-sort-mode');
      patchState({
        communitySortModes: { ...state.communitySortModes, [postId]: mode },
        communityAllCommentsVisible: {
          ...state.communityAllCommentsVisible,
          [postId]: mode === 'ALL_COMMENTS',
        },
      });
    });
  });

  container.querySelectorAll('[data-toggle-all-post]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const postId = btn.getAttribute('data-toggle-all-post');
      const expand = btn.getAttribute('data-toggle-dir') === 'expand';
      patchState({
        communityAllCommentsVisible: { ...state.communityAllCommentsVisible, [postId]: expand },
      });
    });
  });

  container.querySelectorAll('[data-submit-comment]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const postId = form.getAttribute('data-submit-comment');
      const txt = form.comment.value.trim();
      if (!txt) return;
      try {
        await addComment(postId, txt);
        form.comment.value = '';
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-like-comment]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const postId = btn.getAttribute('data-like-comment');
      const commentId = btn.getAttribute('data-comment-id');
      toggleCommentLike(postId, commentId);
    });
  });

  container.querySelectorAll('[data-delete-comment]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const postId = btn.getAttribute('data-delete-comment');
      const commentId = btn.getAttribute('data-del-comment-id');
      try {
        await deleteComment(postId, commentId);
        showToast('Comentario eliminado.');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-edit-post]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const post = state.posts.find((p) => p.id === btn.getAttribute('data-edit-post'));
      if (post) openModal('edit_post', post);
    });
  });

  container.querySelectorAll('[data-delete-post]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const postId = btn.getAttribute('data-delete-post');
      if (!confirm('¿Eliminar esta publicación y sus comentarios?')) return;
      try {
        await deletePost(postId);
        showToast('Publicación eliminada.');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-open-family-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const fid = btn.getAttribute('data-open-family-id');
      if (!fid) return;
      try {
        await loadFamilyPublicProfile(fid);
        openModal('family_profile');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}
