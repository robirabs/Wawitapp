package com.wawitapp.data.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class ChatConversation(
    val id: String,
    @SerialName("donation_id") val donationId: String,
    @SerialName("donation_title") val coordinatingItemTitle: String,
    @SerialName("contact_name") val contactName: String,
    @SerialName("last_message") val lastMessage: String,
    @SerialName("updated_at") val updatedAt: String
)

@Serializable
data class ChatMessage(
    val id: String,
    @SerialName("room_id") val roomId: String,
    @SerialName("sender_id") val senderId: String,
    val content: String,
    @SerialName("created_at") val timestamp: String,
    val isSentByMe: Boolean = false
)
