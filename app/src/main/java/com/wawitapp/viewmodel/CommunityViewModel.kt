package com.wawitapp.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.wawitapp.data.model.CommunityPost
import com.wawitapp.data.model.UserProfile
import com.wawitapp.data.repository.AuthRepository
import com.wawitapp.data.repository.CommunityRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class CommunityViewModel @Inject constructor(
    private val communityRepository: CommunityRepository,
    private val authRepository: AuthRepository
) : ViewModel() {

    val currentUser: StateFlow<UserProfile?> = authRepository.currentUser
    val posts: StateFlow<List<CommunityPost>> = communityRepository.posts

    fun publishAdvice(content: String) {
        val trimmed = content.trim()
        if (trimmed.isEmpty()) return
        val user = currentUser.value ?: return
        viewModelScope.launch {
            communityRepository.publishPost(user, trimmed)
        }
    }

    fun toggleLike(postId: String) {
        communityRepository.toggleLike(postId)
    }

    fun addComment(postId: String, commentText: String) {
        communityRepository.addComment(
            user = currentUser.value,
            postId = postId,
            commentText = commentText
        )
    }
}
