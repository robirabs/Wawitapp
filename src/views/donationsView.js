import {
  acceptDonationRequest,
  deleteDonation,
  openOrCreateDonationChat,
  publishDonation,
  refreshDonations,
  requestDonation,
} from '../api.js';
import {
  DONATION_CATEGORIES,
  DONATION_PUBLISH_CATEGORIES,
  resolveDonationImage,
} from '../constants.js';
import { closeModal, openModal, patchState, showToast, state } from '../state.js';
import { renderThreeDotMenu } from '../ui.js';
import {
  canRequestDonations,
  escapeHtml,
  isSameResidenceArea,
  locationProximityTier,
} from '../utils.js';

function getVisibleDonations() {
  const user = state.currentUser;
  const userCity = user?.manual_location || '';
  const q = state.donationSearchQuery.trim().toLowerCase();

  return state.donations
    .filter((d) => d.status === 'AVAILABLE' && (d.quantity || 1) > 0)
    .filter((d) => state.donationCategoryFilter === 'Todo' || d.category === state.donationCategoryFilter)
    .filter((d) => {
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.manual_location.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const tierA = locationProximityTier(userCity, a.manual_location);
      const tierB = locationProximityTier(userCity, b.manual_location);
      if (tierA !== tierB) return tierA - tierB;
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });
}

export function renderDonationsView() {
  const user = state.currentUser;
  const isActive = canRequestDonations(user.baby_birth_date);
  const donations = getVisibleDonations();

  return `
    <div class="stack-md">
      <!-- Mode Status Banner -->
      <div class="card ${isActive ? 'card-green' : 'card-amber'} row-between" style="flex-wrap:wrap;">
        <div class="row" style="align-items:flex-start;">
          <span class="material-symbols-rounded" style="color:${isActive ? 'var(--green-badge)' : 'var(--amber-text)'};">
            ${isActive ? 'verified' : 'volunteer_activism'}
          </span>
          <div>
            <div style="font-weight:800;font-size:0.92rem;color:${isActive ? 'var(--green-badge)' : 'var(--amber-text)'};">
              ${isActive ? 'Modo Activo (< 36 meses) · Solicitudes y donaciones habilitadas' : 'Modo Histórico (≥ 36 meses) · Puedes publicar donaciones para otras familias'}
            </div>
            <div class="tiny" style="color:var(--charcoal);margin-top:2px;">
              Tu zona actual: <strong>${escapeHtml(user.manual_location)}</strong>. Priorizamos artículos en tu misma ciudad o área metropolitana.
            </div>
          </div>
        </div>
        <button type="button" class="btn btn-deep btn-sm" id="open-publish-donation-btn">
          <span class="material-symbols-rounded" style="font-size:17px;">add</span>
          Publicar donación
        </button>
      </div>

      <!-- Search + Category Chips -->
      <div class="row-between" style="flex-wrap:wrap;">
        <input class="input" type="search" id="donations-search-input" value="${escapeHtml(state.donationSearchQuery)}" placeholder="🔍 Buscar cuna, carrito, pañales o ciudad..." style="max-width:420px;background:var(--white);" />
        <button type="button" class="btn btn-outline btn-sm" id="refresh-donations-btn">
          <span class="material-symbols-rounded" style="font-size:16px;">refresh</span>
          Actualizar
        </button>
      </div>

      <div class="chips-bar">
        ${DONATION_CATEGORIES.map(
          (cat) => `<button type="button" class="chip ${state.donationCategoryFilter === cat ? 'active' : ''}" data-donation-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
        ).join('')}
      </div>

      ${
        donations.length === 0
          ? `<div class="card" style="text-align:center;padding:34px 18px;">
               <div style="font-size:2rem;margin-bottom:6px;">🎁</div>
               <div style="font-weight:700;">No encontramos donaciones en esta categoría</div>
               <div class="muted" style="margin-top:4px;">Prueba otra categoría o anímate a publicar lo que tu bebé ya no usa.</div>
             </div>`
          : `<div class="donation-grid">
               ${donations
                 .map((item) => {
                   const isMine =
                     item.donor_id === user.id || (user.family_id && item.family_id === user.family_id);
                   const sameCity = isSameResidenceArea(user.manual_location, item.manual_location);
                   const alreadyRequested = state.donationRequests.some(
                     (r) =>
                       r.donation_id === item.id &&
                       r.requester_id === user.id &&
                       r.status === 'PENDING'
                   );
                   const coverUrl = resolveDonationImage(item.image_url, item.category, item.title);

                   return `
                     <div class="card donation-card">
                       <div class="donation-cover" style="cursor:pointer;" data-open-donation="${escapeHtml(item.id)}">
                         <img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(item.title)}" loading="lazy" />
                         <span class="pill pill-lavender" style="position:absolute;top:10px;left:10px;background:rgba(255,255,255,0.92);">
                           ${escapeHtml(item.category)}
                         </span>
                         ${
                           item.quantity > 1
                             ? `<span class="pill pill-green" style="position:absolute;top:10px;right:10px;background:rgba(232,248,238,0.95);">${item.quantity} disp.</span>`
                             : ''
                         }
                       </div>
                       <div class="donation-body">
                         <div class="row-between" style="align-items:flex-start;">
                           <h3 style="margin:0;font-size:1rem;cursor:pointer;" data-open-donation="${escapeHtml(item.id)}">${escapeHtml(item.title)}</h3>
                           ${
                             isMine
                               ? renderThreeDotMenu(
                                   `don-${item.id}`,
                                   `<button type="button" class="dropdown-item danger" data-delete-donation="${escapeHtml(item.id)}">
                                      <span class="material-symbols-rounded" style="font-size:17px;">delete_outline</span>
                                      Eliminar donación
                                    </button>`
                                 )
                               : ''
                           }
                         </div>
                         <div class="tiny">📍 ${escapeHtml(item.manual_location)} · Por <strong>${escapeHtml(item.donor_name)}</strong> · ${escapeHtml(item.relativeTime)}</div>
                         <p class="muted" style="margin:0;font-size:0.86rem;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
                           ${escapeHtml(item.description)}
                         </p>
                         <div class="row" style="margin-top:auto;padding-top:6px;">
                           ${
                             isMine
                               ? `<button type="button" class="btn btn-soft btn-sm" style="width:100%;" data-open-donation="${escapeHtml(item.id)}">Ver solicitudes y detalles</button>`
                               : `<button type="button" class="btn ${alreadyRequested ? 'btn-soft' : 'btn-deep'} btn-sm" style="flex:1;" data-req-donation="${escapeHtml(item.id)}" ${!isActive || !sameCity || alreadyRequested ? 'disabled' : ''}>
                                    ${alreadyRequested ? 'Solicitada' : !isActive ? 'Solo Activo' : !sameCity ? 'Otra ciudad' : 'Solicitar'}
                                  </button>
                                  <button type="button" class="btn btn-outline btn-sm" data-chat-donation="${escapeHtml(item.id)}" ${!isActive ? 'disabled' : ''}>
                                    <span class="material-symbols-rounded" style="font-size:16px;">chat</span>
                                  </button>`
                           }
                         </div>
                       </div>
                     </div>
                   `;
                 })
                 .join('')}
             </div>`
      }
    </div>
  `;
}

export function renderPublishDonationModal() {
  return `
    <div class="modal-backdrop">
      <div class="modal-card">
        <div class="row-between" style="margin-bottom:12px;">
          <h3 style="margin:0;">Publicar nueva donación solidaria</h3>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>
        <form id="publish-donation-form" class="stack-md">
          <div class="field-group">
            <label class="field-label">Título del artículo *</label>
            <input class="input" type="text" name="title" placeholder="Ej. Cochecito de paseo plegable" required />
          </div>
          <div class="field-group">
            <label class="field-label">Categoría</label>
            <div class="chips-bar" id="pub-cat-chips">
              ${DONATION_PUBLISH_CATEGORIES.map(
                (c, i) => `<button type="button" class="chip ${i === 0 ? 'active' : ''}" data-pub-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`
              ).join('')}
            </div>
            <input type="hidden" name="category" id="pub-cat-val" value="${DONATION_PUBLISH_CATEGORIES[0]}" />
          </div>
          <div class="grid-2">
            <div class="field-group">
              <label class="field-label">Cantidad disponible</label>
              <input class="input" type="number" name="quantity" min="1" max="99" value="1" required />
            </div>
            <div class="field-group">
              <label class="field-label">Foto real (opcional)</label>
              <input class="input" type="file" id="pub-don-file" accept="image/*" style="padding:8px;" />
            </div>
          </div>
          <div class="field-group">
            <label class="field-label">Descripción y estado *</label>
            <textarea class="textarea" name="description" placeholder="Ej. Muy buen estado, entrega en mano en zona centro." required></textarea>
          </div>
          <div class="row-between" style="justify-content:flex-end;">
            <button type="button" class="btn btn-soft" data-close-modal="true">Cancelar</button>
            <button type="submit" class="btn btn-deep" id="pub-don-submit">Publicar artículo</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function renderDonationDetailModal(donation) {
  if (!donation) return '';
  const user = state.currentUser;
  const isMine = donation.donor_id === user.id || (user.family_id && donation.family_id === user.family_id);
  const pendingReqs = state.donationRequests.filter((r) => r.donation_id === donation.id && r.status === 'PENDING');
  const coverUrl = resolveDonationImage(donation.image_url, donation.category, donation.title);

  return `
    <div class="modal-backdrop">
      <div class="modal-card stack-md">
        <div class="row-between">
          <h3 style="margin:0;">${escapeHtml(donation.title)}</h3>
          <button type="button" class="icon-btn" data-close-modal="true"><span class="material-symbols-rounded">close</span></button>
        </div>
        <img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(donation.title)}" style="width:100%;max-height:240px;object-fit:cover;border-radius:16px;" />
        <div class="row-wrap">
          <span class="pill pill-lavender">${escapeHtml(donation.category)}</span>
          <span class="pill pill-green">${donation.quantity} unidades disponibles</span>
          <span class="pill pill-gray">📍 ${escapeHtml(donation.manual_location)}</span>
        </div>
        <div style="font-size:0.94rem;line-height:1.55;">${escapeHtml(donation.description)}</div>
        <div class="tiny">Publicado por <strong>${escapeHtml(donation.donor_name)}</strong> · ${escapeHtml(donation.relativeTime)}</div>

        ${
          isMine
            ? `<div class="stack-sm">
                 <div style="font-weight:700;font-size:0.9rem;">Solicitudes pendientes (${pendingReqs.length})</div>
                 ${
                   pendingReqs.length === 0
                     ? `<div class="muted">Aún no hay solicitudes pendientes para este artículo.</div>`
                     : pendingReqs
                         .map(
                           (req) => `
                       <div class="card card-lavender row-between" style="padding:10px 12px;">
                         <div>
                           <div style="font-weight:700;font-size:0.88rem;">${escapeHtml(req.requester_name || 'Familia Wawitapp')}</div>
                           <div class="tiny">${escapeHtml(req.relativeTime)}</div>
                         </div>
                         <button type="button" class="btn btn-deep btn-sm" data-accept-don-req="${escapeHtml(donation.id)}" data-req-id="${escapeHtml(req.id)}" data-requester-id="${escapeHtml(req.requester_id)}">
                           Aceptar solicitud
                         </button>
                       </div>
                     `
                         )
                         .join('')
                 }
               </div>
               <button type="button" class="btn btn-danger-outline" data-delete-donation="${escapeHtml(donation.id)}">
                 <span class="material-symbols-rounded" style="font-size:18px;">delete_outline</span>
                 Eliminar donación
               </button>`
            : `<div class="row">
                 <button type="button" class="btn btn-deep" style="flex:1;" data-req-donation="${escapeHtml(donation.id)}">Solicitar artículo</button>
                 <button type="button" class="btn btn-outline" data-chat-donation="${escapeHtml(donation.id)}">Chatear con ${escapeHtml(donation.donor_name)}</button>
               </div>`
        }
      </div>
    </div>
  `;
}

export function bindDonationsEvents(container) {
  const search = container.querySelector('#donations-search-input');
  search?.addEventListener('input', () => {
    patchState({ donationSearchQuery: search.value });
  });

  container.querySelectorAll('[data-donation-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      patchState({ donationCategoryFilter: btn.getAttribute('data-donation-cat') });
    });
  });

  container.querySelector('#refresh-donations-btn')?.addEventListener('click', async () => {
    try {
      await refreshDonations();
      showToast('Donaciones actualizadas.');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  container.querySelector('#open-publish-donation-btn')?.addEventListener('click', () => {
    openModal('publish_donation');
  });

  container.querySelectorAll('[data-open-donation]').forEach((el) => {
    el.addEventListener('click', () => {
      const item = state.donations.find((d) => d.id === el.getAttribute('data-open-donation'));
      if (item) openModal('donation_detail', item);
    });
  });

  container.querySelectorAll('[data-req-donation]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = state.donations.find((d) => d.id === btn.getAttribute('data-req-donation'));
      if (!item) return;
      try {
        await requestDonation(item);
        closeModal();
        showToast('Solicitud enviada al donante.');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-chat-donation]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = state.donations.find((d) => d.id === btn.getAttribute('data-chat-donation'));
      if (!item) return;
      try {
        await openOrCreateDonationChat(item);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  container.querySelectorAll('[data-delete-donation]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = state.donations.find((d) => d.id === btn.getAttribute('data-delete-donation'));
      if (!item || !confirm(`¿Eliminar "${item.title}" de donaciones?`)) return;
      try {
        await deleteDonation(item);
        closeModal();
        showToast('Donación eliminada.');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}

export function bindDonationModals(modalRoot) {
  modalRoot.querySelectorAll('[data-pub-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      modalRoot.querySelectorAll('[data-pub-cat]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      modalRoot.querySelector('#pub-cat-val').value = btn.getAttribute('data-pub-cat');
    });
  });

  modalRoot.querySelector('#publish-donation-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const submitBtn = modalRoot.querySelector('#pub-don-submit');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Publicando...';
    try {
      const fileInput = modalRoot.querySelector('#pub-don-file');
      await publishDonation({
        title: form.title.value,
        description: form.description.value,
        category: modalRoot.querySelector('#pub-cat-val').value,
        quantity: form.quantity.value,
        imageFile: fileInput?.files?.[0] || null,
      });
      closeModal();
      showToast('Donación publicada correctamente.');
    } catch (err) {
      showToast(err.message, true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Publicar artículo';
    }
  });

  modalRoot.querySelectorAll('[data-accept-don-req]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await acceptDonationRequest(
          btn.getAttribute('data-accept-don-req'),
          btn.getAttribute('data-requester-id'),
          btn.getAttribute('data-req-id')
        );
        closeModal();
        showToast('¡Solicitud aceptada! Puedes coordinar en Mensajes.');
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });
}
