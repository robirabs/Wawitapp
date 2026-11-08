package com.wawitapp.data.repository

import android.content.Context
import com.wawitapp.BuildConfig
import com.wawitapp.data.model.UserProfile
import com.wawitapp.data.model.UserProfileDto
import com.wawitapp.domain.util.EmailValidator
import com.wawitapp.domain.util.WorldCitiesCatalog
import dagger.hilt.android.qualifiers.ApplicationContext
import io.github.jan.supabase.SupabaseClient
import io.github.jan.supabase.auth.auth
import io.github.jan.supabase.auth.providers.builtin.Email
import io.github.jan.supabase.postgrest.from
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.time.LocalDate
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton

@Serializable
data class LocalAccountRecord(
    val id: String,
    val fullName: String,
    val email: String,
    val password: String,
    val manualLocation: String,
    val babyBirthDateIso: String
) {
    fun toUserProfile(): UserProfile = UserProfile(
        id = id,
        fullName = fullName,
        email = email,
        manualLocation = manualLocation,
        babyBirthDate = runCatching { LocalDate.parse(babyBirthDateIso) }
            .getOrDefault(LocalDate.now().minusMonths(8))
    )
}

@Singleton
class AuthRepository @Inject constructor(
    @ApplicationContext private val context: Context,
    private val supabaseClient: SupabaseClient
) {
    companion object {
        /**
         * Modo Local Activo por defecto (guarda las cuentas en el teléfono).
         * Cuando conectes tu proyecto de Supabase más adelante en `local.properties`,
         * cambia `FORCE_LOCAL_MODE = false` para sincronizar con la nube.
         */
        const val FORCE_LOCAL_MODE = true
        private const val PREFS_NAME = "wawitapp_local_auth_prefs"
        private const val KEY_ACCOUNTS_JSON = "registered_accounts_json"
        private const val KEY_ACTIVE_EMAIL = "active_user_email"
    }

    private val prefs by lazy {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    }

    private val json = Json { ignoreUnknownKeys = true }

    private val _currentUser = MutableStateFlow<UserProfile?>(loadPersistedActiveUser())
    val currentUser: StateFlow<UserProfile?> = _currentUser.asStateFlow()

    val isSupabaseActive: Boolean
        get() = !FORCE_LOCAL_MODE && !BuildConfig.SUPABASE_URL.contains("placeholder-project")

    private fun getStoredAccounts(): MutableList<LocalAccountRecord> {
        val raw = prefs.getString(KEY_ACCOUNTS_JSON, null) ?: return mutableListOf()
        return runCatching {
            json.decodeFromString<List<LocalAccountRecord>>(raw).toMutableList()
        }.getOrDefault(mutableListOf())
    }

    private fun saveStoredAccounts(accounts: List<LocalAccountRecord>) {
        val serialized = json.encodeToString(accounts)
        prefs.edit().putString(KEY_ACCOUNTS_JSON, serialized).apply()
    }

    private fun loadPersistedActiveUser(): UserProfile? {
        val activeEmail = prefs.getString(KEY_ACTIVE_EMAIL, null) ?: return null
        return getStoredAccounts()
            .firstOrNull { it.email.equals(activeEmail, ignoreCase = true) }
            ?.toUserProfile()
    }

    suspend fun login(email: String, password: String): Result<UserProfile> {
        return runCatching {
            val cleanEmail = email.trim()
            if (!EmailValidator.isValidEmail(cleanEmail)) {
                throw IllegalArgumentException("El correo electrónico no tiene un formato válido (ej. usuario@dominio.com).")
            }
            if (password.isBlank()) {
                throw IllegalArgumentException("Por favor ingresa tu contraseña.")
            }

            if (isSupabaseActive) {
                supabaseClient.auth.signInWith(Email) {
                    this.email = cleanEmail
                    this.password = password
                }
                val userId = supabaseClient.auth.currentUserOrNull()?.id
                    ?: error("No se pudo obtener la sesión del usuario.")
                val profileDto = supabaseClient.from("profiles")
                    .select {
                        filter { eq("id", userId) }
                    }
                    .decodeSingle<UserProfileDto>()
                val profile = UserProfile.fromDto(profileDto)
                _currentUser.value = profile
                profile
            } else {
                val accounts = getStoredAccounts()
                val matchingAccount = accounts.firstOrNull {
                    it.email.equals(cleanEmail, ignoreCase = true)
                } ?: throw IllegalArgumentException(
                    "No existe ninguna cuenta registrada en el teléfono con el correo \"$cleanEmail\". Por favor, regístrate primero."
                )

                if (matchingAccount.password != password) {
                    throw IllegalArgumentException("Contraseña incorrecta. Verifica tus credenciales e inténtalo de nuevo.")
                }

                val profile = matchingAccount.toUserProfile()
                prefs.edit().putString(KEY_ACTIVE_EMAIL, profile.email).apply()
                _currentUser.value = profile
                profile
            }
        }
    }

    suspend fun register(
        fullName: String,
        email: String,
        password: String,
        manualLocation: String,
        babyBirthDate: LocalDate
    ): Result<UserProfile> {
        return runCatching {
            val cleanName = fullName.trim()
            val cleanEmail = email.trim().lowercase()
            val cleanLocation = manualLocation.trim()

            if (cleanName.length < 2) {
                throw IllegalArgumentException("Ingresa tu nombre completo válido.")
            }
            if (!EmailValidator.isValidEmail(cleanEmail)) {
                throw IllegalArgumentException("El correo electrónico no tiene un formato válido (ej. ejemplo@correo.com).")
            }
            if (password.length < 6) {
                throw IllegalArgumentException("La contraseña debe tener al menos 6 caracteres.")
            }
            if (!WorldCitiesCatalog.isValidCity(cleanLocation)) {
                throw IllegalArgumentException("Debes seleccionar una ciudad real de la lista desplegable (no se permiten ciudades inventadas).")
            }

            if (isSupabaseActive) {
                supabaseClient.auth.signUpWith(Email) {
                    this.email = cleanEmail
                    this.password = password
                }
                val userId = supabaseClient.auth.currentUserOrNull()?.id
                    ?: UUID.randomUUID().toString()
                val profile = UserProfile(
                    id = userId,
                    fullName = cleanName,
                    email = cleanEmail,
                    manualLocation = cleanLocation,
                    babyBirthDate = babyBirthDate
                )
                supabaseClient.from("profiles").upsert(profile.toDto())
                _currentUser.value = profile
                profile
            } else {
                val accounts = getStoredAccounts()
                if (accounts.any { it.email.equals(cleanEmail, ignoreCase = true) }) {
                    throw IllegalArgumentException("Ya existe una cuenta registrada en este teléfono con el correo \"$cleanEmail\".")
                }

                val newRecord = LocalAccountRecord(
                    id = UUID.randomUUID().toString(),
                    fullName = cleanName,
                    email = cleanEmail,
                    password = password,
                    manualLocation = cleanLocation,
                    babyBirthDateIso = babyBirthDate.toString()
                )
                accounts.add(newRecord)
                saveStoredAccounts(accounts)
                prefs.edit().putString(KEY_ACTIVE_EMAIL, newRecord.email).apply()

                val profile = newRecord.toUserProfile()
                _currentUser.value = profile
                profile
            }
        }
    }

    suspend fun sendPasswordReset(email: String): Result<Unit> {
        return runCatching {
            val cleanEmail = email.trim()
            if (!EmailValidator.isValidEmail(cleanEmail)) {
                throw IllegalArgumentException("Ingresa un correo electrónico con formato válido para recuperar tu contraseña.")
            }
            if (isSupabaseActive) {
                supabaseClient.auth.resetPasswordForEmail(cleanEmail)
            } else {
                val exists = getStoredAccounts().any { it.email.equals(cleanEmail, ignoreCase = true) }
                if (!exists) {
                    throw IllegalArgumentException("No encontramos ninguna cuenta local asociada a \"$cleanEmail\".")
                }
            }
        }
    }

    fun updateProfileLocally(
        fullName: String,
        manualLocation: String,
        babyBirthDate: LocalDate
    ): Result<UserProfile> {
        return runCatching {
            val current = _currentUser.value ?: error("No hay sesión activa.")
            val cleanName = fullName.trim().ifBlank { current.fullName }
            val cleanLocation = manualLocation.trim()

            if (!WorldCitiesCatalog.isValidCity(cleanLocation)) {
                throw IllegalArgumentException("Selecciona una ciudad válida de la lista desplegable.")
            }

            val updatedProfile = current.copy(
                fullName = cleanName,
                manualLocation = cleanLocation,
                babyBirthDate = babyBirthDate
            )
            _currentUser.value = updatedProfile

            val accounts = getStoredAccounts()
            val updatedAccounts = accounts.map { record ->
                if (record.id == current.id || record.email.equals(current.email, ignoreCase = true)) {
                    record.copy(
                        fullName = cleanName,
                        manualLocation = cleanLocation,
                        babyBirthDateIso = babyBirthDate.toString()
                    )
                } else {
                    record
                }
            }
            saveStoredAccounts(updatedAccounts)
            updatedProfile
        }
    }

    fun updateBabyBirthDateForPreview(newBirthDate: LocalDate) {
        val current = _currentUser.value ?: return
        updateProfileLocally(current.fullName, current.manualLocation, newBirthDate)
    }

    fun logout() {
        prefs.edit().remove(KEY_ACTIVE_EMAIL).apply()
        _currentUser.value = null
    }
}
