package com.wawitapp.viewmodel

import androidx.lifecycle.ViewModel
import com.wawitapp.data.model.ChatConversation
import com.wawitapp.data.model.ChatMessage
import com.wawitapp.data.model.DonationItem
import com.wawitapp.data.repository.AuthRepository
import com.wawitapp.data.repository.ChatRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.StateFlow
import javax.inject.Inject

@HiltViewModel
class ChatViewModel @Inject constructor(
    private val chatRepository: ChatRepository,
    private val authRepository: AuthRepository
) : ViewModel() {

    val conversations: StateFlow<List<ChatConversation>> = chatRepository.conversations
    val messagesByRoom: StateFlow<Map<String, List<ChatMessage>>> = chatRepository.messagesByRoom

    fun sendMessage(roomId: String, content: String) {
        val senderId = authRepository.currentUser.value?.id ?: "me"
        chatRepository.sendMessage(roomId, senderId, content)
    }

    fun startCoordinationForDonation(donation: DonationItem): ChatConversation {
        return chatRepository.getOrCreateConversationForDonation(donation)
    }
}
