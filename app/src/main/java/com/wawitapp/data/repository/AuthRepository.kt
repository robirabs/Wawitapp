package com.wawitapp.data.repository

import com.wawitapp.BuildConfig
import com.wawitapp.data.model.UserProfile
import com.wawitapp.data.model.UserProfileDto
import io.github.jan.supabase.SupabaseClient
import io.github.jan.supabase.auth.auth
import io.github.jan.supabase.auth.providers.builtin.Email
import io.github.jan.supabase.postgrest.from
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.time.LocalDate
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class AuthRepository @Inject constructor(
    private val supabaseClient: SupabaseClient
) {
    companion object {
        /**
         * Modo Local Activo por defecto:
         * Cuando conectes tu proyecto de Supabase más adelante en `local.properties`,
         * cambia `FORCE_LOCAL_MODE = false` para sincronizar con la nube.
         */
        const val FORCE_LOCAL_MODE = true
    }

    private val defaultLocalProfile = UserProfile(
        id = "user-local-1",
        fullName = "María López",
        email = "maria.lopez@wawitapp.es",
        manualLocation = "Centro, Madrid",
        babyBirthDate = LocalDate.now().minusMonths(8)
    )

    private val _currentUser = MutableStateFlow<UserProfile?>(defaultLocalProfile)
    val currentUser: StateFlow<UserProfile?> = _currentUser.asStateFlow()

    val isSupabaseActive: Boolean
        get() = !FORCE_LOCAL_MODE && !BuildConfig.SUPABASE_URL.contains("placeholder-project")

    suspend fun login(email: String, password: String): Result<UserProfile> {
        return runCatching {
            if (isSupabaseActive) {
                supabaseClient.auth.signInWith(Email) {
                    this.email = email.trim()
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
                val isHistoricalDemo = email.contains("historico", ignoreCase = true)
                val demoBirthDate = if (isHistoricalDemo) {
                    LocalDate.now().minusMonths(40) // 40 meses -> Modo Histórico
                } else {
                    LocalDate.now().minusMonths(8)  // 8 meses -> Modo Activo
                }
                val displayName = email.substringBefore("@")
                    .replace(".", " ")
                    .split(" ")
                    .filter { it.isNotBlank() }
                    .joinToString(" ") { it.replaceFirstChar { c -> c.uppercase() } }
                    .ifBlank { "María López" }

                val profile = UserProfile(
                    id = "user-local-1",
                    fullName = displayName,
                    email = email.trim().ifBlank { "maria.lopez@wawitapp.es" },
                    manualLocation = _currentUser.value?.manualLocation ?: "Centro, Madrid",
                    babyBirthDate = demoBirthDate
                )
                _currentUser.value = profile
                profile
            }
        }
    }

    fun activateDefaultLocalProfile(): UserProfile {
        val current = _currentUser.value ?: defaultLocalProfile
        _currentUser.value = current
        return current
    }

    suspend fun register(
        fullName: String,
        email: String,
        password: String,
        manualLocation: String,
        babyBirthDate: LocalDate
    ): Result<UserProfile> {
        return runCatching {
            if (isSupabaseActive) {
                supabaseClient.auth.signUpWith(Email) {
                    this.email = email.trim()
                    this.password = password
                }
                val userId = supabaseClient.auth.currentUserOrNull()?.id
                    ?: UUID.randomUUID().toString()
                val profile = UserProfile(
                    id = userId,
                    fullName = fullName.trim(),
                    email = email.trim(),
                    manualLocation = manualLocation.trim(),
                    babyBirthDate = babyBirthDate
                )
                supabaseClient.from("profiles").upsert(profile.toDto())
                _currentUser.value = profile
                profile
            } else {
                val profile = UserProfile(
                    id = "user-local-1",
                    fullName = fullName.trim(),
                    email = email.trim(),
                    manualLocation = manualLocation.trim(),
                    babyBirthDate = babyBirthDate
                )
                _currentUser.value = profile
                profile
            }
        }
    }

    suspend fun sendPasswordReset(email: String): Result<Unit> {
        return runCatching {
            if (isSupabaseActive) {
                supabaseClient.auth.resetPasswordForEmail(email.trim())
            }
        }
    }

    fun updateProfileLocally(
        fullName: String,
        manualLocation: String,
        babyBirthDate: LocalDate
    ) {
        val current = _currentUser.value ?: defaultLocalProfile
        _currentUser.value = current.copy(
            fullName = fullName.trim().ifBlank { current.fullName },
            manualLocation = manualLocation.trim().ifBlank { current.manualLocation },
            babyBirthDate = babyBirthDate
        )
    }

    fun updateBabyBirthDateForPreview(newBirthDate: LocalDate) {
        val current = _currentUser.value ?: defaultLocalProfile
        _currentUser.value = current.copy(babyBirthDate = newBirthDate)
    }

    fun logout() {
        // Mantiene el perfil base listo para volver a entrar en modo local
        _currentUser.value = defaultLocalProfile
    }
}
