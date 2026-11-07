package com.wawitapp.domain.util

import java.time.LocalDate

/**
 * Casos de prueba de validación para la regla de negocio crítica de 36 meses en [BabyAgeValidator].
 */
object BabyAgeValidatorTest {

    fun verifyAllRules() {
        val referenceDate = LocalDate.of(2026, 11, 7)

        // 1. Bebé de 8 meses -> Modo Activo (< 36 meses)
        val eightMonthsOld = referenceDate.minusMonths(8)
        check(!BabyAgeValidator.isHistoricalMode(eightMonthsOld, referenceDate))
        check(BabyAgeValidator.canRequestDonations(eightMonthsOld, referenceDate))

        // 2. Bebé de 35 meses -> Modo Activo (< 36 meses)
        val thirtyFiveMonthsOld = referenceDate.minusMonths(35)
        check(!BabyAgeValidator.isHistoricalMode(thirtyFiveMonthsOld, referenceDate))

        // 3. Bebé de exactamente 36 meses -> Modo Histórico (≥ 36 meses)
        val thirtySixMonthsOld = referenceDate.minusMonths(36)
        check(BabyAgeValidator.isHistoricalMode(thirtySixMonthsOld, referenceDate))
        check(!BabyAgeValidator.canRequestDonations(thirtySixMonthsOld, referenceDate))

        // 4. Bebé de 42 meses -> Modo Histórico (≥ 36 meses)
        val fortyTwoMonthsOld = referenceDate.minusMonths(42)
        check(BabyAgeValidator.isHistoricalMode(fortyTwoMonthsOld, referenceDate))
    }
}
