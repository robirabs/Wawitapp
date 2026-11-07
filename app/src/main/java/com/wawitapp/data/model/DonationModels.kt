package com.wawitapp.data.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

enum class DonationCategory(val label: String) {
    TODO("Todo"),
    PANALES("Pañales"),
    ROPA("Ropa"),
    JUGUETES("Juguetes"),
    CUNA_CARRITOS("Cuna/Carritos");

    companion object {
        fun fromLabel(label: String): DonationCategory {
            return entries.firstOrNull { it.label.equals(label, ignoreCase = true) } ?: PANALES
        }
    }
}

@Serializable
data class DonationItem(
    val id: String,
    @SerialName("donor_id") val donorId: String,
    @SerialName("donor_name") val donorName: String,
    val title: String,
    val description: String,
    val category: String,
    @SerialName("image_url") val imageUrl: String? = null,
    @SerialName("manual_location") val manualLocation: String,
    val status: String = "AVAILABLE",
    @SerialName("created_at") val createdAt: String = "Hoy"
)
