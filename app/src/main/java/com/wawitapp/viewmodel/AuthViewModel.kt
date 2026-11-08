package com.wawitapp.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.wawitapp.data.model.UserProfile
import com.wawitapp.data.repository.AuthRepository
import com.wawitapp.domain.util.EmailValidator
import com.wawitapp.domain.util.WorldCitiesCatalog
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
        val trimmedEmail = email.trim()
        if (trimmedEmail.isBlank() || password.isBlank()) {
            _uiState.update { it.copy(errorMessage = "Por favor, completa tu correo electrónico y contraseña.") }
            return
        }
        if (!EmailValidator.isValidEmail(trimmedEmail)) {
            _uiState.update {
                it.copy(errorMessage = "El formato del correo electrónico no es válido (ej. nombre@correo.com).")
            }
            return
        }

        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null, infoMessage = null) }
            authRepository.login(trimmedEmail, password)
                .onSuccess {
                    _uiState.update { state -> state.copy(isLoading = false) }
                    onSuccess()
                }
                .onFailure { error ->
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            errorMessage = error.message ?: "Error al iniciar sesión."
                        )
                    }
                }
        }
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
        if (fullName.trim().length < 2) {
            _uiState.update { it.copy(errorMessage = "Por favor, ingresa tu nombre completo.") }
            return
        }
        if (!EmailValidator.isValidEmail(email)) {
            _uiState.update {
                it.copy(errorMessage = "Ingresa un correo electrónico con formato válido (ej. ejemplo@correo.com).")
            }
            return
        }
        if (password.length < 6) {
            _uiState.update {
                it.copy(errorMessage = "La contraseña debe tener al menos 6 caracteres.")
            }
            return
        }
        if (!WorldCitiesCatalog.isValidCity(manualLocation)) {
            _uiState.update {
                it.copy(
                    errorMessage = "Debes seleccionar una ciudad real de la lista desplegable (ej. \"Majadahonda, Madrid\"). No se permiten ciudades inventadas."
                )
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
                        errorMessage = error.message ?: "Error al crear la cuenta."
                    )
                }
            }
        }
    }

    fun sendPasswordReset(email: String) {
        viewModelScope.launch {
            authRepository.sendPasswordReset(email)
                .onSuccess {
                    _uiState.update {
                        it.copy(
                            errorMessage = null,
                            infoMessage = "Cuenta verificada para $email. Puedes ingresar tu contraseña registrada."
                        )
                    }
                }
                .onFailure { error ->
                    _uiState.update {
                        it.copy(
                            errorMessage = error.message ?: "No se pudo verificar el correo.",
                            infoMessage = null
                        )
                    }
                }
        }
    }

    fun updateProfile(
        fullName: String,
        manualLocation: String,
        babyBirthDate: LocalDate,
        onError: (String) -> Unit = {},
        onSuccess: () -> Unit = {}
    ) {
        authRepository.updateProfileLocally(fullName, manualLocation, babyBirthDate)
            .onSuccess { onSuccess() }
            .onFailure { onError(it.message ?: "Error al actualizar perfil.") }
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
