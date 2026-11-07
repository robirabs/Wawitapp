package com.wawitapp.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.wawitapp.data.model.UserProfile
import com.wawitapp.data.repository.AuthRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.time.LocalDate
import javax.inject.Inject

data class AuthUiState(
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
    val infoMessage: String? = null
)

@HiltViewModel
class AuthViewModel @Inject constructor(
    private val authRepository: AuthRepository
) : ViewModel() {

    val currentUser: StateFlow<UserProfile?> = authRepository.currentUser

    private val _uiState = MutableStateFlow(AuthUiState())
    val uiState: StateFlow<AuthUiState> = _uiState.asStateFlow()

    fun login(email: String, password: String, onSuccess: () -> Unit) {
        if (email.isBlank() || password.isBlank()) {
            _uiState.update { it.copy(errorMessage = "Por favor, completa tu correo electrónico y contraseña.") }
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null, infoMessage = null) }
            authRepository.login(email, password)
                .onSuccess {
                    _uiState.update { state -> state.copy(isLoading = false) }
                    onSuccess()
                }
                .onFailure { error ->
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            errorMessage = error.localizedMessage ?: "Error al iniciar sesión."
                        )
                    }
                }
        }
    }

    fun quickLocalLogin(onSuccess: () -> Unit) {
        authRepository.activateDefaultLocalProfile()
        onSuccess()
    }

    fun register(
        fullName: String,
        email: String,
        password: String,
        manualLocation: String,
        babyBirthDate: LocalDate?,
        acceptedTerms: Boolean,
        onSuccess: () -> Unit
    ) {
        if (fullName.isBlank() || email.isBlank() || password.length < 6 || manualLocation.isBlank()) {
            _uiState.update {
                it.copy(errorMessage = "Completa todos los campos obligatorios (contraseña mín. 6 caracteres).")
            }
            return
        }
        if (babyBirthDate == null) {
            _uiState.update {
                it.copy(errorMessage = "Selecciona la fecha de nacimiento de tu bebé.")
            }
            return
        }
        if (!acceptedTerms) {
            _uiState.update {
                it.copy(errorMessage = "Debes confirmar que eres padre/madre y aceptar las normativas.")
            }
            return
        }

        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null, infoMessage = null) }
            authRepository.register(
                fullName = fullName,
                email = email,
                password = password,
                manualLocation = manualLocation,
                babyBirthDate = babyBirthDate
            ).onSuccess {
                _uiState.update { state -> state.copy(isLoading = false) }
                onSuccess()
            }.onFailure { error ->
                _uiState.update {
                    it.copy(
                        isLoading = false,
                        errorMessage = error.localizedMessage ?: "Error al crear la cuenta."
                    )
                }
            }
        }
    }

    fun sendPasswordReset(email: String) {
        if (email.isBlank()) {
            _uiState.update { it.copy(errorMessage = "Ingresa tu correo electrónico para recuperar tu contraseña.") }
            return
        }
        viewModelScope.launch {
            authRepository.sendPasswordReset(email).onSuccess {
                _uiState.update {
                    it.copy(
                        errorMessage = null,
                        infoMessage = "Modo Local: Se ha simulado el envío del enlace de recuperación a $email."
                    )
                }
            }
        }
    }

    fun updateProfile(
        fullName: String,
        manualLocation: String,
        babyBirthDate: LocalDate
    ) {
        authRepository.updateProfileLocally(fullName, manualLocation, babyBirthDate)
    }

    fun toggleHistoricalModeForDemo() {
        val user = currentUser.value ?: return
        val newDate = if (user.isHistoricalMode) {
            LocalDate.now().minusMonths(8) // Pasa a Modo Activo (< 36 meses)
        } else {
            LocalDate.now().minusMonths(38) // Pasa a Modo Histórico (≥ 36 meses)
        }
        authRepository.updateBabyBirthDateForPreview(newDate)
    }

    fun logout(onLoggedOut: () -> Unit) {
        authRepository.logout()
        onLoggedOut()
    }

    fun clearMessages() {
        _uiState.update { it.copy(errorMessage = null, infoMessage = null) }
    }
}
