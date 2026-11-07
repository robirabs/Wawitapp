package com.wawitapp.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.wawitapp.data.model.DonationCategory
import com.wawitapp.data.model.DonationItem
import com.wawitapp.data.model.UserProfile
import com.wawitapp.data.repository.AuthRepository
import com.wawitapp.data.repository.DonationsRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class DonationsViewModel @Inject constructor(
    private val donationsRepository: DonationsRepository,
    private val authRepository: AuthRepository
) : ViewModel() {

    val currentUser: StateFlow<UserProfile?> = authRepository.currentUser

    private val _searchQuery = MutableStateFlow("")
    val searchQuery: StateFlow<String> = _searchQuery.asStateFlow()

    private val _selectedCategory = MutableStateFlow(DonationCategory.TODO)
    val selectedCategory: StateFlow<DonationCategory> = _selectedCategory.asStateFlow()

    private val _feedbackMessage = MutableStateFlow<String?>(null)
    val feedbackMessage: StateFlow<String?> = _feedbackMessage.asStateFlow()

    val filteredDonations: StateFlow<List<DonationItem>> = combine(
        donationsRepository.donations,
        _searchQuery,
        _selectedCategory
    ) { list, query, category ->
        list.filter { item ->
            val matchesCategory = category == DonationCategory.TODO ||
                item.category.equals(category.label, ignoreCase = true)
            val matchesQuery = query.isBlank() ||
                item.title.contains(query, ignoreCase = true) ||
                item.description.contains(query, ignoreCase = true) ||
                item.manualLocation.contains(query, ignoreCase = true)
            matchesCategory && matchesQuery
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    init {
        viewModelScope.launch {
            donationsRepository.refreshDonations()
        }
    }

    fun onSearchQueryChange(newQuery: String) {
        _searchQuery.value = newQuery
    }

    fun onCategorySelect(category: DonationCategory) {
        _selectedCategory.value = category
    }

    fun publishDonation(
        title: String,
        description: String,
        category: String,
        onPublished: () -> Unit
    ) {
        val user = currentUser.value ?: return
        if (title.isBlank() || description.isBlank()) {
            _feedbackMessage.value = "Por favor completa el título y la descripción del artículo."
            return
        }
        viewModelScope.launch {
            donationsRepository.publishDonation(
                user = user,
                title = title,
                description = description,
                category = category
            ).onSuccess {
                _feedbackMessage.value = "¡Donación publicada con éxito en ${user.manualLocation}!"
                onPublished()
            }
        }
    }

    fun canCurrentUserRequestDonation(): Boolean {
        val user = currentUser.value ?: return true
        return donationsRepository.validateDonationRequestPermission(user).isSuccess
    }

    fun toggleHistoricalModeForDemo() {
        val user = currentUser.value ?: return
        val newDate = if (user.isHistoricalMode) {
            java.time.LocalDate.now().minusMonths(8)
        } else {
            java.time.LocalDate.now().minusMonths(38)
        }
        authRepository.updateBabyBirthDateForPreview(newDate)
    }

    fun clearFeedback() {
        _feedbackMessage.value = null
    }
}
