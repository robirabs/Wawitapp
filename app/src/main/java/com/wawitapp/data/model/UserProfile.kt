package com.wawitapp.data.model

import com.wawitapp.domain.util.BabyAgeValidator
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import java.time.LocalDate

@Serializable
data class UserProfileDto(
    val id: String,
    @SerialName("full_name") val fullName: String,
    val email: String,
    @SerialName("manual_location") val manualLocation: String,
    @SerialName("baby_birth_date") val babyBirthDateIso: String,
    @SerialName("avatar_url") val avatarUrl: String? = null
)

data class UserProfile(
    val id: String,
    val fullName: String,
    val email: String,
    val manualLocation: String,
    val babyBirthDate: LocalDate,
    val avatarUrl: String? = null
) {
    val isHistoricalMode: Boolean
        get() = BabyAgeValidator.isHistoricalMode(babyBirthDate)

    val babyAgeInMonths: Long
        get() = BabyAgeValidator.getAgeInMonths(babyBirthDate)

    val canRequestDonations: Boolean
        get() = BabyAgeValidator.canRequestDonations(babyBirthDate)

    fun toDto(): UserProfileDto = UserProfileDto(
        id = id,
        fullName = fullName,
        email = email,
        manualLocation = manualLocation,
        babyBirthDateIso = babyBirthDate.toString(),
        avatarUrl = avatarUrl
    )

    companion object {
        fun fromDto(dto: UserProfileDto): UserProfile = UserProfile(
            id = dto.id,
            fullName = dto.fullName,
            email = dto.email,
            manualLocation = dto.manualLocation,
            babyBirthDate = runCatching { LocalDate.parse(dto.babyBirthDateIso) }
                .getOrDefault(LocalDate.now().minusMonths(10)),
            avatarUrl = dto.avatarUrl
        )
    }
}
