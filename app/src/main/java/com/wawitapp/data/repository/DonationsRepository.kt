package com.wawitapp.data.repository

import com.wawitapp.BuildConfig
import com.wawitapp.data.model.DonationItem
import com.wawitapp.data.model.UserProfile
import com.wawitapp.domain.util.BabyAgeValidator
import io.github.jan.supabase.SupabaseClient
import io.github.jan.supabase.postgrest.from
import io.github.jan.supabase.storage.storage
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class DonationsRepository @Inject constructor(
    private val supabaseClient: SupabaseClient
) {
    private val isSupabaseActive: Boolean
        get() = !AuthRepository.FORCE_LOCAL_MODE && !BuildConfig.SUPABASE_URL.contains("placeholder-project")

    private val _donations = MutableStateFlow(initialDonations())
    val donations: StateFlow<List<DonationItem>> = _donations.asStateFlow()

    suspend fun refreshDonations() {
        if (!isSupabaseActive) return
        runCatching {
            val remoteList = supabaseClient.from("donations")
                .select()
                .decodeList<DonationItem>()
            if (remoteList.isNotEmpty()) {
                _donations.value = remoteList
            }
        }
    }

    suspend fun publishDonation(
        user: UserProfile,
        title: String,
        description: String,
        category: String,
        imageBytes: ByteArray? = null
    ): Result<DonationItem> {
        return runCatching {
            var uploadedImageUrl: String? = null
            if (isSupabaseActive && imageBytes != null) {
                val bucket = supabaseClient.storage.from("donations-images")
                val path = "${user.id}/${UUID.randomUUID()}.jpg"
                bucket.upload(path, imageBytes)
                uploadedImageUrl = bucket.publicUrl(path)
            }

            val newItem = DonationItem(
                id = UUID.randomUUID().toString(),
                donorId = user.id,
                donorName = user.fullName,
                title = title.trim(),
                description = description.trim(),
                category = category,
                imageUrl = uploadedImageUrl,
                manualLocation = user.manualLocation,
                status = "AVAILABLE",
                createdAt = "Hace un momento"
            )

            if (isSupabaseActive) {
                supabaseClient.from("donations").insert(newItem)
            }

            _donations.update { listOf(newItem) + it }
            newItem
        }
    }

    /**
     * Regla de Negocio Crítica:
     * Valida mediante [BabyAgeValidator] que el usuario NO esté en Modo Histórico (≥ 36 meses)
     * antes de permitir solicitar o contactar por una donación.
     */
    fun validateDonationRequestPermission(user: UserProfile): Result<Unit> {
        return if (BabyAgeValidator.isHistoricalMode(user.babyBirthDate)) {
            Result.failure(
                IllegalStateException(
                    "Modo Histórico activo (bebé ≥ 36 meses): Ya no puedes solicitar donaciones, pero puedes seguir publicando artículos y ayudando a otras familias."
                )
            )
        } else {
            Result.success(Unit)
        }
    }

    private fun initialDonations(): List<DonationItem> = listOf(
        DonationItem(
            id = "don-1",
            donorId = "donor-laura",
            donorName = "Laura G.",
            title = "Paquetes pañales L2",
            description = "Dos paquetes sin abrir de pañales talla 2 (4-8 kg). Mi peque cambió de talla rápido y están intactos.",
            category = "Pañales",
            imageUrl = null,
            manualLocation = "Centro, Madrid",
            createdAt = "Hace 1 hora"
        ),
        DonationItem(
            id = "don-2",
            donorId = "donor-carlos",
            donorName = "Carlos M.",
            title = "Lote ropa 0-6 m",
            description = "8 bodies de algodón orgánico, 4 pijamas y 2 gorritos de recién nacido en perfecto estado, recién lavados con jabón neutro.",
            category = "Ropa",
            imageUrl = null,
            manualLocation = "Chamberí, Madrid",
            createdAt = "Hace 3 horas"
        ),
        DonationItem(
            id = "don-3",
            donorId = "donor-elena",
            donorName = "Elena R.",
            title = "Juguetes est.",
            description = "Gimnasio sensorial de madera, mordedores de silicona alimentaria y bloques blandos para estimulación temprana (3-12 meses).",
            category = "Juguetes",
            imageUrl = null,
            manualLocation = "Majadahonda, Madrid",
            createdAt = "Hace 5 horas"
        ),
        DonationItem(
            id = "don-4",
            donorId = "user-local-1",
            donorName = "María López",
            title = "Cuna colecho madera",
            description = "Minicuna de colecho regulable en 5 alturas con colchón transpirable incluido. Ideal para los primeros 6-8 meses.",
            category = "Cuna/Carritos",
            imageUrl = null,
            manualLocation = "Centro, Madrid",
            createdAt = "Ayer"
        ),
        DonationItem(
            id = "don-5",
            donorId = "donor-pablo",
            donorName = "Pablo S.",
            title = "Silla paseo plegable",
            description = "Carrito ligero tipo paraguas, plegado con una sola mano y capota XL. Nuestro peque ya cumplió 3 años y queremos donarlo.",
            category = "Cuna/Carritos",
            imageUrl = null,
            manualLocation = "Arganzuela, Madrid",
            createdAt = "Ayer"
        ),
        DonationItem(
            id = "don-6",
            donorId = "user-local-1",
            donorName = "María López",
            title = "Abrigo y buzo 12-18 m",
            description = "Buzo polar acolchado con manoplas integradas para invierno, casi sin uso.",
            category = "Ropa",
            imageUrl = null,
            manualLocation = "Centro, Madrid",
            createdAt = "Hace 2 días"
        )
    )
}
