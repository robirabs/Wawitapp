package com.wawitapp.data.repository

import com.wawitapp.data.model.ChatConversation
import com.wawitapp.data.model.ChatMessage
import com.wawitapp.data.model.DonationItem
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import java.time.LocalTime
import java.time.format.DateTimeFormatter
import java.util.UUID
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class ChatRepository @Inject constructor() {

    private val timeFormatter = DateTimeFormatter.ofPattern("HH:mm")

    private val _conversations = MutableStateFlow(initialConversations())
    val conversations: StateFlow<List<ChatConversation>> = _conversations.asStateFlow()

    private val _messagesByRoom = MutableStateFlow(initialMessages())
    val messagesByRoom: StateFlow<Map<String, List<ChatMessage>>> = _messagesByRoom.asStateFlow()

    fun sendMessage(roomId: String, senderId: String, content: String) {
        val trimmed = content.trim()
        if (trimmed.isEmpty()) return

        val nowStr = LocalTime.now().format(timeFormatter)
        val newMsg = ChatMessage(
            id = UUID.randomUUID().toString(),
            roomId = roomId,
            senderId = senderId,
            content = trimmed,
            timestamp = nowStr,
            isSentByMe = true
        )

        _messagesByRoom.update { currentMap ->
            val currentMessages = currentMap[roomId].orEmpty()
            currentMap + (roomId to (currentMessages + newMsg))
        }

        _conversations.update { list ->
            list.map { conv ->
                if (conv.id == roomId) {
                    conv.copy(lastMessage = trimmed, updatedAt = nowStr)
                } else {
                    conv
                }
            }
        }
    }

    /**
     * Abre o crea una sala de chat vinculada al artículo donado que se está coordinando.
     */
    fun getOrCreateConversationForDonation(donation: DonationItem): ChatConversation {
        val existing = _conversations.value.firstOrNull {
            it.donationId == donation.id || it.coordinatingItemTitle.equals(donation.title, ignoreCase = true)
        }
        if (existing != null) return existing

        val newRoomId = "room-${UUID.randomUUID()}"
        val newConv = ChatConversation(
            id = newRoomId,
            donationId = donation.id,
            coordinatingItemTitle = donation.title,
            contactName = donation.donorName,
            lastMessage = "¡Hola! Me interesa coordinar la recogida de ${donation.title}.",
            updatedAt = "Ahora"
        )
        val initialMsg = ChatMessage(
            id = UUID.randomUUID().toString(),
            roomId = newRoomId,
            senderId = "me",
            content = "¡Hola ${donation.donorName}! Vi tu publicación de \"${donation.title}\" en ${donation.manualLocation}. ¿Sigue disponible?",
            timestamp = LocalTime.now().format(timeFormatter),
            isSentByMe = true
        )

        _conversations.update { listOf(newConv) + it }
        _messagesByRoom.update { it + (newRoomId to listOf(initialMsg)) }
        return newConv
    }

    private fun initialConversations(): List<ChatConversation> = listOf(
        ChatConversation(
            id = "room-laura",
            donationId = "don-1",
            coordinatingItemTitle = "Pañales L2",
            contactName = "Laura G.",
            lastMessage = "¡Perfecto! Nos vemos a las 17:30 junto al centro de salud.",
            updatedAt = "18:05"
        ),
        ChatConversation(
            id = "room-carlos",
            donationId = "don-2",
            coordinatingItemTitle = "Lote ropa 0-6 m",
            contactName = "Carlos M.",
            lastMessage = "Te guardo también un par de muselinas suaves.",
            updatedAt = "Ayer"
        ),
        ChatConversation(
            id = "room-elena",
            donationId = "don-3",
            coordinatingItemTitle = "Juguetes est.",
            contactName = "Elena R.",
            lastMessage = "¡Muchas gracias a vosotros! Que lo disfrute mucho el peque.",
            updatedAt = "Lun"
        )
    )

    private fun initialMessages(): Map<String, List<ChatMessage>> = mapOf(
        "room-laura" to listOf(
            ChatMessage(
                id = "m-1",
                roomId = "room-laura",
                senderId = "donor-laura",
                content = "¡Hola! Sí, aún tengo los dos paquetes de Pañales L2 sin abrir 😊.",
                timestamp = "17:58",
                isSentByMe = false
            ),
            ChatMessage(
                id = "m-2",
                roomId = "room-laura",
                senderId = "me",
                content = "¡Qué bien Laura! Vivimos también por Centro, Madrid. ¿Te viene bien si paso hoy por la tarde?",
                timestamp = "18:01",
                isSentByMe = true
            ),
            ChatMessage(
                id = "m-3",
                roomId = "room-laura",
                senderId = "donor-laura",
                content = "¡Perfecto! Nos vemos a las 17:30 junto al centro de salud.",
                timestamp = "18:05",
                isSentByMe = false
            )
        ),
        "room-carlos" to listOf(
            ChatMessage(
                id = "m-4",
                roomId = "room-carlos",
                senderId = "me",
                content = "Hola Carlos, muchas gracias por donar el lote de ropa 0-6 m.",
                timestamp = "12:15",
                isSentByMe = true
            ),
            ChatMessage(
                id = "m-5",
                roomId = "room-carlos",
                senderId = "donor-carlos",
                content = "Te guardo también un par de muselinas suaves.",
                timestamp = "12:20",
                isSentByMe = false
            )
        ),
        "room-elena" to listOf(
            ChatMessage(
                id = "m-6",
                roomId = "room-elena",
                senderId = "donor-elena",
                content = "¡Muchas gracias a vosotros! Que lo disfrute mucho el peque.",
                timestamp = "19:10",
                isSentByMe = false
            )
        )
    )
}
