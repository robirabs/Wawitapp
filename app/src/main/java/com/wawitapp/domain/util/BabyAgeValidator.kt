package com.wawitapp.domain.util

import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit

/**
 * Regla de Negocio Crítica de Wawitapp (Límite de 3 años / 36 meses):
 * - Modo Activo (< 36 meses): El usuario puede publicar donaciones, solicitar artículos,
 *   usar el chat, el muro social y los foros.
 * - Modo Histórico (≥ 36 meses): El perfil pasa automáticamente a estado "Histórico".
 *   Se bloquea la acción de Solicitar Donaciones para evitar abusos, pero se mantiene activa
 *   la capacidad de Ofrecer/Publicar Donaciones y participar dando consejos en la comunidad.
 */
object BabyAgeValidator {

    const val HISTORICAL_MODE_THRESHOLD_MONTHS = 36L
    private val displayFormatter: DateTimeFormatter = DateTimeFormatter.ofPattern("dd / MM / yyyy")

    /**
     * Calcula dinámicamente si el perfil se encuentra en Modo Histórico (≥ 36 meses).
     */
    fun isHistoricalMode(babyBirthDate: LocalDate, currentDate: LocalDate = LocalDate.now()): Boolean {
        val months = ChronoUnit.MONTHS.between(babyBirthDate, currentDate)
        return months >= HISTORICAL_MODE_THRESHOLD_MONTHS
    }

    /**
     * Devuelve la edad del bebé en meses completos.
     */
    fun getAgeInMonths(babyBirthDate: LocalDate, currentDate: LocalDate = LocalDate.now()): Long {
        return ChronoUnit.MONTHS.between(babyBirthDate, currentDate).coerceAtLeast(0L)
    }

    /**
     * Verifica si el usuario tiene permitido solicitar una donación.
     */
    fun canRequestDonations(babyBirthDate: LocalDate, currentDate: LocalDate = LocalDate.now()): Boolean {
        return !isHistoricalMode(babyBirthDate, currentDate)
    }

    /**
     * Formatea la fecha de nacimiento en el formato requerido por la UI: DD / MM / YYYY.
     */
    fun formatBirthDateForDisplay(babyBirthDate: LocalDate): String {
        return babyBirthDate.format(displayFormatter)
    }

    /**
     * Devuelve una etiqueta legible del estado del perfil y la edad actual del peque.
     */
    fun getProfileModeBadgeText(babyBirthDate: LocalDate, currentDate: LocalDate = LocalDate.now()): String {
        val months = getAgeInMonths(babyBirthDate, currentDate)
        return if (isHistoricalMode(babyBirthDate, currentDate)) {
            "Modo Histórico ($months meses · Solo donar y aconsejar)"
        } else {
            "Modo Activo ($months meses · Acceso completo)"
        }
    }
}
